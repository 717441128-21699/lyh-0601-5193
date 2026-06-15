
import { Router, type Request, type Response } from 'express'
import { warnings, approvals, type Warning, type Approval } from '../data/mockData.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, level, status, regionCode } = req.query

    let result: Warning[] = [...warnings]

    if (type) {
      result = result.filter(w => w.type === type)
    }

    if (level) {
      const levelNum = parseInt(level as string, 10)
      if (!isNaN(levelNum)) {
        result = result.filter(w => w.level === levelNum)
      }
    }

    if (status) {
      result = result.filter(w => w.status === status)
    }

    if (regionCode) {
      result = result.filter(w => w.regionCode.startsWith(regionCode as string))
    }

    result = result.map(warning => {
      const hasApproval = approvals.some(a => a.warningId === warning.id)
      if (hasApproval && (warning.status === 'pending' || warning.status === 'confirmed')) {
        return { ...warning, status: 'processing' as const }
      }
      return warning
    })

    result.sort((a, b) => new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime())

    res.json({
      success: true,
      data: result,
      total: result.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取预警列表失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const warning = warnings.find(w => w.id === id)

    if (!warning) {
      res.status(404).json({
        success: false,
        error: '预警不存在'
      })
      return
    }

    res.json({
      success: true,
      data: warning
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取预警详情失败'
    })
  }
})

router.post('/:id/confirm', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { comment } = req.body

    const warningIndex = warnings.findIndex(w => w.id === id)

    if (warningIndex === -1) {
      res.status(404).json({
        success: false,
        error: '预警不存在'
      })
      return
    }

    if (warnings[warningIndex].status !== 'pending') {
      res.status(400).json({
        success: false,
        error: '当前预警状态不支持确认操作'
      })
      return
    }

    warnings[warningIndex] = {
      ...warnings[warningIndex],
      status: 'confirmed'
    }

    res.json({
      success: true,
      data: warnings[warningIndex],
      message: '预警已确认'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '确认预警失败'
    })
  }
})

router.post('/:id/create-approval', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { proposedBy = 'system', type = 'pumping_reduction', title, content } = req.body

    const warningIndex = warnings.findIndex(w => w.id === id)

    if (warningIndex === -1) {
      res.status(404).json({
        success: false,
        error: '预警不存在'
      })
      return
    }

    if (warnings[warningIndex].status === 'resolved' || warnings[warningIndex].status === 'processing') {
      res.status(400).json({
        success: false,
        error: '当前预警状态不支持生成方案'
      })
      return
    }

    const warning = warnings[warningIndex]

    const existingApproval = approvals.find(a => a.warningId === id)
    if (existingApproval) {
      res.json({
        success: true,
        data: existingApproval,
        message: '审批方案已存在'
      })
      return
    }

    const newApproval: Approval = {
      id: `app-${Date.now()}`,
      warningId: id,
      type: type as 'pumping_reduction' | 'recharge',
      title: title || `${warning.regionName}${type === 'pumping_reduction' ? '地下水压采' : '回灌'}方案`,
      content: content || `针对预警"${warning.description}"，建议实施${type === 'pumping_reduction' ? '压采' : '回灌'}措施。`,
      proposedBy,
      regionCode: warning.regionCode,
      regionName: warning.regionName,
      status: 'station_pending',
      createdAt: new Date().toISOString()
    }

    approvals.unshift(newApproval)

    warnings[warningIndex] = {
      ...warning,
      status: 'processing'
    }

    res.json({
      success: true,
      data: newApproval,
      warning: warnings[warningIndex],
      message: '压采方案已生成，等待审批'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '生成审批方案失败'
    })
  }
})

export default router
