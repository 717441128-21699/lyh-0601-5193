
import { Router, type Request, type Response } from 'express'
import { warnings, type Warning } from '../data/mockData.js'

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

export default router
