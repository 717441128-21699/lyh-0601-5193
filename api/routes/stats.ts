
import { Router, type Request, type Response } from 'express'
import {
  provinceStats,
  monitoringWells,
  warnings,
  miningPlans,
  diagnosisReports,
  type ProvinceStats,
  type MonitoringWell,
  type Warning,
  type MiningPlan,
  type DiagnosisReport
} from '../data/mockData.js'

const router = Router()

function filterByRegionCode<T extends { regionCode?: string }>(items: T[], regionCode?: string): T[] {
  if (!regionCode) return items
  return items.filter(item => item.regionCode && item.regionCode.startsWith(regionCode))
}

function getSubRegionKey(well: MonitoringWell, role: string | undefined, regionCode: string | undefined): string {
  if (!role || role === 'national' || !regionCode) {
    return well.province
  }
  if (role === 'provincial') {
    return well.city
  }
  if (role === 'municipal') {
    return well.district
  }
  return well.district
}

function getRegionCodePrefix(regionCode: string, role: string | undefined): number {
  if (!role) return 2
  if (role === 'national') return 2
  if (role === 'provincial') return 4
  if (role === 'municipal') return 6
  return 6
}

function buildRegionStats(
  wells: MonitoringWell[],
  warningList: Warning[],
  role: string | undefined,
  parentRegionCode: string | undefined
) {
  const subRegionMap = new Map<string, {
    name: string
    code: string
    wellCount: number
    activeWellCount: number
    warningCount: number
    cumulativeSubsidence: number
    subsidenceSum: number
    overminingCount: number
  }>()

  wells.forEach(well => {
    let key: string
    let name: string
    let code: string

    if (!role || role === 'national' || !parentRegionCode) {
      key = well.province
      name = well.province
      code = well.regionCode.slice(0, 2) + '0000'
    } else if (role === 'provincial') {
      key = well.city
      name = well.city
      code = well.regionCode.slice(0, 4) + '00'
    } else if (role === 'municipal') {
      key = well.district
      name = well.district
      code = well.regionCode
    } else {
      key = well.district
      name = well.district
      code = well.regionCode
    }

    if (!subRegionMap.has(key)) {
      subRegionMap.set(key, {
        name,
        code,
        wellCount: 0,
        activeWellCount: 0,
        warningCount: 0,
        cumulativeSubsidence: 0,
        subsidenceSum: 0,
        overminingCount: 0
      })
    }

    const entry = subRegionMap.get(key)!
    entry.wellCount++
    if (well.status === 'active') {
      entry.activeWellCount++
    }

    const baseSubsidence = 5 + (well.depth % 30) * 0.5
    entry.subsidenceSum += baseSubsidence
    entry.cumulativeSubsidence += baseSubsidence * 3
    if (baseSubsidence > 15) {
      entry.overminingCount++
    }
  })

  warningList.forEach(w => {
    let matchedKey: string | null = null

    const matchingWell = wells.find(well => well.regionCode === w.regionCode || w.regionCode.startsWith(well.regionCode.slice(0, 4)))
    if (matchingWell) {
      if (!role || role === 'national' || !parentRegionCode) {
        matchedKey = matchingWell.province
      } else if (role === 'provincial') {
        matchedKey = matchingWell.city
      } else if (role === 'municipal') {
        matchedKey = matchingWell.district
      } else {
        matchedKey = matchingWell.district
      }
    }

    if (matchedKey && subRegionMap.has(matchedKey)) {
      subRegionMap.get(matchedKey)!.warningCount++
    } else {
      for (const [key, entry] of subRegionMap) {
        if (w.regionCode.startsWith(entry.code.slice(0, 2)) || entry.code.startsWith(w.regionCode.slice(0, 2))) {
          entry.warningCount++
          break
        }
      }
    }
  })

  const result: Array<ProvinceStats & {
    avgSubsidenceRate: number
    overminingRate: number
  }> = []

  for (const [, entry] of subRegionMap) {
    const avgSubsidenceRate = entry.wellCount > 0 ? Math.round((entry.subsidenceSum / entry.wellCount) * 10) / 10 : 0
    const overminingRate = entry.wellCount > 0 ? Math.round((entry.overminingCount / entry.wellCount) * 100) : 0

    result.push({
      code: entry.code,
      name: entry.name,
      wellCount: entry.wellCount,
      overminingRate,
      avgSubsidenceRate,
      warningCount: entry.warningCount,
      cumulativeSubsidence: Math.round(entry.cumulativeSubsidence * 10) / 10
    })
  }

  return result.sort((a, b) => b.overminingRate - a.overminingRate)
}

function getRoleFromRegionCode(regionCode?: string): 'national' | 'provincial' | 'municipal' | 'station' | undefined {
  if (!regionCode) return undefined
  if (regionCode === '100000') return 'national'
  if (regionCode.endsWith('0000')) return 'provincial'
  if (regionCode.endsWith('00')) return 'municipal'
  return 'station'
}

router.get('/provinces', async (req: Request, res: Response): Promise<void> => {
  try {
    const { sortBy = 'overminingRate', order = 'desc', regionCode } = req.query

    const role = getRoleFromRegionCode(regionCode as string | undefined)
    const filteredWells = filterByRegionCode(monitoringWells, regionCode as string | undefined)
    const filteredWarnings = filterByRegionCode(warnings, regionCode as string | undefined)

    let result: Array<ProvinceStats & { avgSubsidenceRate: number; overminingRate: number }>

    if (!regionCode || role === 'national') {
      result = [...provinceStats] as Array<ProvinceStats & { avgSubsidenceRate: number; overminingRate: number }>
    } else {
      result = buildRegionStats(filteredWells, filteredWarnings, role, regionCode as string | undefined)
    }

    const sortField = sortBy as keyof typeof result[0]
    if (sortField && result.length > 0 && sortField in result[0]) {
      result.sort((a, b) => {
        const aVal = a[sortField] as number
        const bVal = b[sortField] as number
        return order === 'asc' ? aVal - bVal : bVal - aVal
      })
    }

    res.json({
      success: true,
      data: result,
      total: result.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取省份统计失败'
    })
  }
})

router.get('/overview', async (req: Request, res: Response): Promise<void> => {
  try {
    const { regionCode } = req.query
    const role = getRoleFromRegionCode(regionCode as string | undefined)

    const filteredWells = filterByRegionCode(monitoringWells, regionCode as string | undefined)
    const filteredWarnings = filterByRegionCode(warnings, regionCode as string | undefined)
    const filteredPlans = filterByRegionCode(miningPlans as Array<MiningPlan & { regionCode?: string }>, regionCode as string | undefined)
    const filteredReports = filterByRegionCode(diagnosisReports as Array<DiagnosisReport & { regionCode?: string }>, regionCode as string | undefined)

    const totalWells = filteredWells.length
    const activeWells = filteredWells.filter(w => w.status === 'active').length
    const totalWarnings = filteredWarnings.length
    const pendingWarnings = filteredWarnings.filter(w => w.status === 'pending').length

    let regionStatsList: Array<ProvinceStats & { avgSubsidenceRate: number; overminingRate: number }>
    if (!regionCode || role === 'national') {
      regionStatsList = [...provinceStats] as Array<ProvinceStats & { avgSubsidenceRate: number; overminingRate: number }>
    } else {
      regionStatsList = buildRegionStats(filteredWells, filteredWarnings, role, regionCode as string | undefined)
    }

    const totalSubsidence = regionStatsList.reduce((sum, p) => sum + (p.cumulativeSubsidence || 0), 0)
    const avgOverminingRate = regionStatsList.length > 0
      ? regionStatsList.reduce((sum, p) => sum + p.overminingRate, 0) / regionStatsList.length
      : 0
    const totalPlans = filteredPlans.length
    const totalReports = filteredReports.length

    const overview = {
      totalWells,
      activeWells,
      totalWarnings,
      pendingWarnings,
      totalSubsidence: Math.round(totalSubsidence * 100) / 100,
      avgOverminingRate: Math.round(avgOverminingRate * 100) / 100,
      totalPlans,
      totalReports,
      wellCount: totalWells,
      warningCount: totalWarnings,
      reportCount: totalReports,
      approvalCount: Math.max(0, totalWarnings - 2),
      planCount: totalPlans
    }

    const monthlyWarningTrend = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const baseCount = Math.max(1, Math.floor(totalWarnings / 3))
      monthlyWarningTrend.push({
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        waterLevelWarnings: Math.max(0, baseCount + Math.floor(Math.random() * 5) - 2),
        subsidenceWarnings: Math.max(0, Math.floor(baseCount * 0.6) + Math.floor(Math.random() * 4) - 1),
        totalWarnings: Math.max(0, baseCount + Math.floor(baseCount * 0.6) + Math.floor(Math.random() * 6) - 3)
      })
    }

    const topSubsidenceProvinces = [...regionStatsList]
      .sort((a, b) => (b.avgSubsidenceRate || 0) - (a.avgSubsidenceRate || 0))
      .slice(0, 10)
      .map(p => ({
        code: p.code,
        name: p.name,
        avgSubsidenceRate: p.avgSubsidenceRate || 0,
        cumulativeSubsidence: p.cumulativeSubsidence || 0,
        warningCount: p.warningCount || 0
      }))

    const topOverminingProvinces = [...regionStatsList]
      .sort((a, b) => (b.overminingRate || 0) - (a.overminingRate || 0))
      .slice(0, 10)
      .map(p => ({
        code: p.code,
        name: p.name,
        overminingRate: p.overminingRate || 0,
        wellCount: p.wellCount || 0
      }))

    const aquiferStats = [
      { name: '第四系含水层', wellCount: Math.round(totalWells * 0.35), overminingRate: 35.8, avgSubsidenceRate: 18.5 },
      { name: '新近系含水层', wellCount: Math.round(totalWells * 0.15), overminingRate: 42.3, avgSubsidenceRate: 25.6 },
      { name: '奥陶系含水层', wellCount: Math.round(totalWells * 0.25), overminingRate: 28.5, avgSubsidenceRate: 12.3 },
      { name: '寒武系含水层', wellCount: Math.round(totalWells * 0.15), overminingRate: 18.2, avgSubsidenceRate: 8.5 },
      { name: '其他含水层', wellCount: Math.max(0, totalWells - Math.round(totalWells * 0.9)), overminingRate: 12.5, avgSubsidenceRate: 5.2 }
    ]

    const mappedProvinceStats = regionStatsList.map(p => ({
      province: p.name,
      name: p.name,
      code: p.code,
      overminingRate: p.overminingRate || 0,
      overExtractionRate: p.overminingRate || 0,
      subsidenceRate: p.avgSubsidenceRate || 0,
      avgSubsidenceRate: p.avgSubsidenceRate || 0,
      wellCount: p.wellCount || 0,
      warningCount: p.warningCount || 0,
      cumulativeSubsidence: p.cumulativeSubsidence || 0
    }))

    res.json({
      success: true,
      data: {
        ...overview,
        provinceStats: mappedProvinceStats,
        regionStats: mappedProvinceStats.map(p => ({
          regionCode: p.code,
          regionName: p.province,
          wellCount: p.wellCount,
          activeWellCount: Math.round(p.wellCount * 0.85),
          avgWaterLevel: 20 + Math.random() * 10,
          avgSubsidenceRate: p.avgSubsidenceRate,
          warningCount: p.warningCount,
          complianceRate: 60 + Math.random() * 35
        })),
        monthlyWarningTrend,
        topSubsidenceProvinces,
        topOverminingProvinces,
        aquiferStats
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取总览统计失败'
    })
  }
})

export default router
