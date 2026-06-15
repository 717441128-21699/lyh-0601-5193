
import { Router, type Request, type Response } from 'express'
import { monitoringWells, waterLevelRecords, type MonitoringWell, type WaterLevelRecord } from '../data/mockData.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { province, aquifer, status, regionCode } = req.query

    let wells: MonitoringWell[] = [...monitoringWells]

    if (province) {
      wells = wells.filter(w => w.province === province)
    }

    if (aquifer) {
      wells = wells.filter(w => w.aquifer === aquifer)
    }

    if (status) {
      wells = wells.filter(w => w.status === status)
    }

    if (regionCode) {
      wells = wells.filter(w => w.regionCode.startsWith(regionCode as string))
    }

    res.json({
      success: true,
      data: wells,
      total: wells.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取监测井列表失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const well = monitoringWells.find(w => w.id === id)

    if (!well) {
      res.status(404).json({
        success: false,
        error: '监测井不存在'
      })
      return
    }

    res.json({
      success: true,
      data: well
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取监测井详情失败'
    })
  }
})

router.get('/:id/water-levels', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const { days = '90' } = req.query

    const well = monitoringWells.find(w => w.id === id)
    if (!well) {
      res.status(404).json({
        success: false,
        error: '监测井不存在'
      })
      return
    }

    let records: WaterLevelRecord[] = waterLevelRecords.filter(r => r.wellId === id)

    const daysNum = parseInt(days as string, 10)
    if (!isNaN(daysNum) && daysNum > 0) {
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - daysNum)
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
      error: '获取水位记录失败'
    })
  }
})

export default router
