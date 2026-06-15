
import { Router, type Request, type Response } from 'express'
import { approvals, users, warnings, type Approval, type Warning } from '../data/mockData.js'

const router = Router()

const getNextStatus = (currentStatus: Approval['status']): Approval['status'] | null => {
  switch (currentStatus) {
    case 'station_pending':
      return 'provincial_pending'
    case 'provincial_pending':
      return 'national_pending'
    case 'national_pending':
      return 'approved'
    default:
      return null
  }
}

const getApprovalRole = (status: Approval['status']): 'station' | 'provincial' | 'national' | null => {
  switch (status) {
    case 'station_pending':
      return 'station'
    case 'provincial_pending':
      return 'provincial'
    case 'national_pending':
      return 'national'
    default:
      return null
  }
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, status, warningId, regionCode } = req.query

    let result: Approval[] = [...approvals]

    if (type) {
      result = result.filter(a => a.type === type)
    }

    if (status) {
      result = result.filter(a => a.status === status)
    }

    if (warningId) {
      result = result.filter(a => a.warningId === warningId)
    }

    if (regionCode) {
      result = result.filter(a => a.regionCode && a.regionCode.startsWith(regionCode as string))
    }

    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const resultWithWarningData = result.map(approval => {
      const warning = warnings.find(w => w.id === approval.warningId)
      if (warning) {
        return {
          ...approval,
          warningData: {
            id: warning.id,
            level: warning.level,
            description: warning.description,
            status: warning.status,
            title: warning.type === 'water_level' ? '地下水位预警' : '地面沉降预警'
          }
        }
      }
      return approval
    })

    res.json({
      success: true,
      data: resultWithWarningData,
      total: resultWithWarningData.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取审批列表失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const approval = approvals.find(a => a.id === id)

    if (!approval) {
      res.status(404).json({
        success: false,
        error: '审批不存在'
      })
      return
    }

    const proposer = users.find(u => u.username === approval.proposedBy)
    const warning = warnings.find(w => w.id === approval.warningId)

    const data: any = {
      ...approval,
      proposerName: proposer?.name || approval.proposedBy
    }

    if (warning) {
      data.warningData = {
        id: warning.id,
        level: warning.level,
        description: warning.description,
        status: warning.status,
        title: warning.type === 'water_level' ? '地下水位预警' : '地面沉降预警'
      }
    }

    res.json({
      success: true,
      data
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取审批详情失败'
    })
  }
})

router.post('/:id/approve', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { comment, approvedBy = '系统管理员' } = req.body

    const approvalIndex = approvals.findIndex(a => a.id === id)

    if (approvalIndex === -1) {
      res.status(404).json({
        success: false,
        error: '审批不存在'
      })
      return
    }

    const approval = approvals[approvalIndex]
    const role = getApprovalRole(approval.status)
    const nextStatus = getNextStatus(approval.status)

    if (!role || !nextStatus) {
      res.status(400).json({
        success: false,
        error: '当前状态不支持审批操作'
      })
      return
    }

    const approvalKey = `${role}Approval` as 'stationApproval' | 'provincialApproval' | 'nationalApproval'

    approvals[approvalIndex] = {
      ...approval,
      status: nextStatus,
      [approvalKey]: {
        approved: true,
        comment: comment || '同意',
        approvedBy,
        approvedAt: new Date().toISOString()
      }
    }

    res.json({
      success: true,
      data: approvals[approvalIndex],
      message: '审批通过'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '审批失败'
    })
  }
})

router.post('/:id/reject', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { comment, rejectedBy = '系统管理员' } = req.body

    const approvalIndex = approvals.findIndex(a => a.id === id)

    if (approvalIndex === -1) {
      res.status(404).json({
        success: false,
        error: '审批不存在'
      })
      return
    }

    const approval = approvals[approvalIndex]
    const role = getApprovalRole(approval.status)

    if (!role) {
      res.status(400).json({
        success: false,
        error: '当前状态不支持驳回操作'
      })
      return
    }

    const approvalKey = `${role}Approval` as 'stationApproval' | 'provincialApproval' | 'nationalApproval'

    approvals[approvalIndex] = {
      ...approval,
      status: 'rejected',
      [approvalKey]: {
        approved: false,
        comment: comment || '驳回',
        approvedBy: rejectedBy,
        approvedAt: new Date().toISOString()
      }
    }

    res.json({
      success: true,
      data: approvals[approvalIndex],
      message: '审批已驳回'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '驳回失败'
    })
  }
})

export default router
