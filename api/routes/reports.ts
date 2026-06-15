
import { Router, type Request, type Response } from 'express'
import { diagnosisReports, type DiagnosisReport } from '../data/mockData.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { level, regionCode, startDate, endDate } = req.query

    let result: DiagnosisReport[] = [...diagnosisReports]

    if (level) {
      result = result.filter(r => r.level === level)
    }

    if (regionCode) {
      result = result.filter(r => r.regionCode.startsWith(regionCode as string))
    }

    if (startDate) {
      const start = new Date(startDate as string)
      result = result.filter(r => new Date(r.reportDate) >= start)
    }

    if (endDate) {
      const end = new Date(endDate as string)
      result = result.filter(r => new Date(r.reportDate) <= end)
    }

    result.sort((a, b) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime())

    const simplifiedResult = result.map(r => ({
      id: r.id,
      title: r.title,
      reportDate: r.reportDate,
      regionCode: r.regionCode,
      regionName: r.regionName,
      level: r.level,
      complianceRate: r.complianceRate,
      hotspotCount: r.subsidenceHotspots.length,
      recommendationCount: r.recommendations.length
    }))

    res.json({
      success: true,
      data: simplifiedResult,
      total: simplifiedResult.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取报告列表失败'
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const report = diagnosisReports.find(r => r.id === id)

    if (!report) {
      res.status(404).json({
        success: false,
        error: '报告不存在'
      })
      return
    }

    const waterLevelTrend = []
    const yoyChange = report.waterLevelAnalysis.yearOnYearChange
    const momChange = report.waterLevelAnalysis.monthOnMonthChange

    for (let i = 11; i >= 0; i--) {
      const date = new Date(report.reportDate)
      date.setMonth(date.getMonth() - i)
      const baseChange = (11 - i) / 11
      const seasonalFactor = Math.sin((i / 12) * Math.PI * 2) * 0.3
      const levelChange = yoyChange * baseChange + seasonalFactor
      waterLevelTrend.push({
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        avgLevel: Math.round((report.waterLevelAnalysis.avgLevel - levelChange) * 10) / 10
      })
    }

    const subsidenceTrend = []
    for (let i = 11; i >= 0; i--) {
      const date = new Date(report.reportDate)
      date.setMonth(date.getMonth() - i)
      const baseRate = report.subsidenceHotspots.length > 0
        ? report.subsidenceHotspots[0].annualRate / 12
        : 2
      const cumulativeFactor = (12 - i) * baseRate
      const noise = Math.sin((i / 6) * Math.PI) * baseRate * 0.3
      subsidenceTrend.push({
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        subsidenceRate: Math.round((cumulativeFactor + noise) * 10) / 10
      })
    }

    res.json({
      success: true,
      data: {
        ...report,
        waterLevelTrend,
        subsidenceTrend
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取报告详情失败'
    })
  }
})

export default router
