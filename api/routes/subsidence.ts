
import { Router, type Request, type Response } from 'express'
import { subsidenceRecords, subsidencePoints, type SubsidenceRecord } from '../data/mockData.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { pointId, months = '12', source } = req.query

    let records: SubsidenceRecord[] = [...subsidenceRecords]

    if (pointId) {
      records = records.filter(r => r.pointId === pointId)
    }

    if (source) {
      records = records.filter(r => r.source === source)
    }

    const monthsNum = parseInt(months as string, 10)
    if (!isNaN(monthsNum) && monthsNum > 0) {
      const cutoffDate = new Date()
      cutoffDate.setMonth(cutoffDate.getMonth() - monthsNum)
      records = records.filter(r => new Date(r.timestamp) >= cutoffDate)
    }

    records.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    res.json({
      success: true,
      data: records,
      total: records.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取沉降记录失败'
    })
  }
})

router.get('/points', async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({
      success: true,
      data: subsidencePoints,
      total: subsidencePoints.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取沉降监测点失败'
    })
  }
})

router.get('/:pointId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { pointId } = req.params
    const { months = '24' } = req.query

    const point = subsidencePoints.find(p => p.pointId === pointId)
    if (!point) {
      res.status(404).json({
        success: false,
        error: '沉降监测点不存在'
      })
      return
    }

    let records: SubsidenceRecord[] = subsidenceRecords.filter(r => r.pointId === pointId)

    const monthsNum = parseInt(months as string, 10)
    if (!isNaN(monthsNum) && monthsNum > 0) {
      const cutoffDate = new Date()
      cutoffDate.setMonth(cutoffDate.getMonth() - monthsNum)
      records = records.filter(r => new Date(r.timestamp) >= cutoffDate)
    }

    records.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    const latestRecord = records[records.length - 1]
    const firstRecord = records[0]

    let trend: 'up' | 'down' | 'stable' = 'stable'
    if (latestRecord && firstRecord) {
      const diff = latestRecord.cumulativeSubsidence - firstRecord.cumulativeSubsidence
      if (diff > 5) trend = 'down'
      else if (diff < -5) trend = 'up'
    }

    res.json({
      success: true,
      data: {
        point,
        records,
        latestData: latestRecord || null,
        trend,
        total: records.length
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取沉降点详情失败'
    })
  }
})

export default router
