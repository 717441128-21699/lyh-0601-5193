
import { Router, type Request, type Response } from 'express'
import { monitoringWells, waterLevelRecords, type MonitoringWell, type WaterLevelRecord } from '../data/mockData.js'

const router = Router()

const wellExtraInfo: Record<string, {
  address: string
  manager: string
  phone: string
  constructionDate: string
  waterLevelMin: number
  waterLevelMax: number
  warningThreshold: number
}> = {
  'well-1': {
    address: '河北省石家庄市长安区广安大街15号',
    manager: '张建国',
    phone: '13800138001',
    constructionDate: '2018-05-12',
    waterLevelMin: 28.5,
    waterLevelMax: 45.2,
    warningThreshold: 28.0
  },
  'well-2': {
    address: '河北省石家庄市桥西区自强路88号',
    manager: '李淑芬',
    phone: '13800138002',
    constructionDate: '2017-08-20',
    waterLevelMin: 32.1,
    waterLevelMax: 52.8,
    warningThreshold: 31.5
  },
  'well-3': {
    address: '河北省邯郸市邯山区陵园路56号',
    manager: '王志远',
    phone: '13800138003',
    constructionDate: '2019-03-15',
    waterLevelMin: 85.3,
    waterLevelMax: 128.6,
    warningThreshold: 84.0
  },
  'well-4': {
    address: '河北省保定市竞秀区朝阳北大街233号',
    manager: '赵红梅',
    phone: '13800138004',
    constructionDate: '2016-11-08',
    waterLevelMin: 42.0,
    waterLevelMax: 68.5,
    warningThreshold: 41.2
  },
  'well-5': {
    address: '山东省济南市历下区趵突泉南路168号',
    manager: '刘清泉',
    phone: '13800138005',
    constructionDate: '2020-01-22',
    waterLevelMin: 65.8,
    waterLevelMax: 95.2,
    warningThreshold: 65.0
  },
  'well-6': {
    address: '山东省青岛市城阳区正阳中路120号',
    manager: '孙晓东',
    phone: '13800138006',
    constructionDate: '2019-09-10',
    waterLevelMin: 18.5,
    waterLevelMax: 35.2,
    warningThreshold: 18.0
  },
  'well-7': {
    address: '山西省太原市小店区长治路77号',
    manager: '周文昌',
    phone: '13800138007',
    constructionDate: '2018-06-30',
    waterLevelMin: 58.2,
    waterLevelMax: 88.5,
    warningThreshold: 57.5
  },
  'well-8': {
    address: '河南省郑州市金水区花园路109号',
    manager: '吴雅琴',
    phone: '13800138008',
    constructionDate: '2017-04-18',
    waterLevelMin: 35.5,
    waterLevelMax: 62.3,
    warningThreshold: 34.8
  },
  'well-9': {
    address: '北京市通州区新华大街55号',
    manager: '郑海涛',
    phone: '13800138009',
    constructionDate: '2020-07-15',
    waterLevelMin: 22.8,
    waterLevelMax: 48.6,
    warningThreshold: 22.0
  },
  'well-10': {
    address: '天津市滨海新区塘沽解放路33号',
    manager: '马丽娟',
    phone: '13800138010',
    constructionDate: '2016-02-28',
    waterLevelMin: 105.5,
    waterLevelMax: 168.2,
    warningThreshold: 104.0
  }
}

const statusMap: Record<string, string> = {
  active: '正常',
  maintenance: '维护中',
  inactive: '停用'
}

const aquiferMap: Record<string, string> = {
  '第四系含水层': '浅层潜水',
  '新近系含水层': '深层承压水',
  '奥陶系含水层': '岩溶水',
  '寒武系含水层': '岩溶水'
}

function enrichWell(well: MonitoringWell, records: WaterLevelRecord[]) {
  const extra = wellExtraInfo[well.id] || {
    address: `${well.province}${well.city}${well.district}`,
    manager: '待指派',
    phone: '-',
    constructionDate: '-',
    waterLevelMin: 20,
    waterLevelMax: 60,
    warningThreshold: 18
  }
  const wellRecords = records.filter(r => r.wellId === well.id).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
  const latest = wellRecords[wellRecords.length - 1]
  const latestLevel = latest ? latest.waterLevel : (extra.waterLevelMin + extra.waterLevelMax) / 2
  const latestTemp = latest ? (latest as any).temperature ?? 15.5 + (well.depth % 8) * 0.3 : 15.5 + (well.depth % 8) * 0.3
  return {
    ...well,
    aquiferType: aquiferMap[well.aquifer] || well.aquifer,
    statusText: statusMap[well.status] || well.status,
    status: statusMap[well.status] || well.status,
    address: extra.address,
    manager: extra.manager,
    phone: extra.phone,
    constructionDate: extra.constructionDate,
    waterLevelMin: extra.waterLevelMin,
    waterLevelMax: extra.waterLevelMax,
    warningThreshold: extra.warningThreshold,
    latestLevel: Number(latestLevel.toFixed(2)),
    latestDepth: Number((well.depth - latestLevel).toFixed(2)),
    latestTemp: Number(latestTemp.toFixed(1)),
    latestTime: latest ? new Date(latest.timestamp).toISOString().slice(0, 10) : '-'
  }
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { province, aquifer, status, regionCode } = req.query

    let wells: MonitoringWell[] = [...monitoringWells]

    if (province) {
      wells = wells.filter(w => w.province === province)
    }

    if (aquifer) {
      wells = wells.filter(w => w.aquifer === aquifer || aquiferMap[w.aquifer] === aquifer)
    }

    if (status) {
      wells = wells.filter(w => w.status === status || statusMap[w.status] === status)
    }

    if (regionCode) {
      wells = wells.filter(w => w.regionCode.startsWith(regionCode as string))
    }

    const enrichedWells = wells.map(w => enrichWell(w, waterLevelRecords))

    res.json({
      success: true,
      data: enrichedWells,
      total: enrichedWells.length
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

    const enriched = enrichWell(well, waterLevelRecords)

    res.json({
      success: true,
      data: enriched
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

    const enrichedRecords = records.map(r => ({
      ...r,
      date: new Date(r.timestamp).toISOString().slice(0, 10),
      temperature: (r as any).temperature ?? 15.0 + (r.waterLevel % 10) * 0.4
    }))

    res.json({
      success: true,
      data: enrichedRecords,
      total: enrichedRecords.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取水位记录失败'
    })
  }
})

export default router
