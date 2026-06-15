
import { Router, type Request, type Response } from 'express'
import { provinceStats, getOverviewStats } from '../data/mockData.js'

const router = Router()

router.get('/provinces', async (req: Request, res: Response): Promise<void> => {
  try {
    const { sortBy = 'overminingRate', order = 'desc' } = req.query

    let result = [...provinceStats]

    const sortField = sortBy as keyof typeof provinceStats[0]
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
    const overview = getOverviewStats()

    const monthlyWarningTrend = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      monthlyWarningTrend.push({
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        waterLevelWarnings: 3 + Math.floor(Math.random() * 8),
        subsidenceWarnings: 2 + Math.floor(Math.random() * 6),
        totalWarnings: 5 + Math.floor(Math.random() * 12)
      })
    }

    const topSubsidenceProvinces = [...provinceStats]
      .sort((a, b) => b.avgSubsidenceRate - a.avgSubsidenceRate)
      .slice(0, 10)
      .map(p => ({
        code: p.code,
        name: p.name,
        avgSubsidenceRate: p.avgSubsidenceRate,
        cumulativeSubsidence: p.cumulativeSubsidence,
        warningCount: p.warningCount
      }))

    const topOverminingProvinces = [...provinceStats]
      .sort((a, b) => b.overminingRate - a.overminingRate)
      .slice(0, 10)
      .map(p => ({
        code: p.code,
        name: p.name,
        overminingRate: p.overminingRate,
        wellCount: p.wellCount
      }))

    const aquiferStats = [
      { name: '第四系含水层', wellCount: 2356, overminingRate: 35.8, avgSubsidenceRate: 18.5 },
      { name: '新近系含水层', wellCount: 856, overminingRate: 42.3, avgSubsidenceRate: 25.6 },
      { name: '奥陶系含水层', wellCount: 1245, overminingRate: 28.5, avgSubsidenceRate: 12.3 },
      { name: '寒武系含水层', wellCount: 678, overminingRate: 18.2, avgSubsidenceRate: 8.5 },
      { name: '其他含水层', wellCount: 423, overminingRate: 12.5, avgSubsidenceRate: 5.2 }
    ]

    res.json({
      success: true,
      data: {
        ...overview,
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
