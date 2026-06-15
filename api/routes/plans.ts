
import { Router, type Request, type Response } from 'express'
import { miningPlans, type MiningPlan, type DistrictPlan } from '../data/mockData.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { year, regionCode, status } = req.query

    let result: MiningPlan[] = [...miningPlans]

    if (year) {
      const yearNum = parseInt(year as string, 10)
      if (!isNaN(yearNum)) {
        result = result.filter(p => p.year === yearNum)
      }
    }

    if (regionCode) {
      result = result.filter(p => p.regionCode.startsWith(regionCode as string))
    }

    if (status) {
      result = result.filter(p => p.status === status)
    }

    result.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())

    res.json({
      success: true,
      data: result,
      total: result.length
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取开采计划列表失败'
    })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { year, regionCode, regionName, districtPlans, uploadedBy } = req.body

    if (!year || !regionCode || !regionName || !districtPlans || !Array.isArray(districtPlans)) {
      res.status(400).json({
        success: false,
        error: '请填写完整的计划信息'
      })
      return
    }

    const newPlan: MiningPlan = {
      id: `plan-${Date.now()}`,
      year: parseInt(year, 10),
      regionCode,
      regionName,
      districtPlans: districtPlans.map((dp: DistrictPlan) => ({
        ...dp,
        predictedRisk: dp.plannedVolume > dp.redLineVolume ? 'high' : dp.plannedVolume > dp.redLineVolume * 0.9 ? 'medium' : 'low'
      })),
      uploadedAt: new Date().toISOString(),
      uploadedBy: uploadedBy || 'system',
      status: 'draft'
    }

    miningPlans.unshift(newPlan)

    res.json({
      success: true,
      data: newPlan,
      message: '开采计划上传成功'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '上传开采计划失败'
    })
  }
})

router.get('/:id/prediction', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params
    const plan = miningPlans.find(p => p.id === id)

    if (!plan) {
      res.status(404).json({
        success: false,
        error: '开采计划不存在'
      })
      return
    }

    const predictions = plan.districtPlans.map(dp => {
      const overRatio = Math.max(0, (dp.plannedVolume - dp.redLineVolume) / dp.redLineVolume)
      const monthlyPredictions = []

      for (let i = 0; i < 12; i++) {
        const baseRisk = overRatio * 100
        const seasonalFactor = Math.sin((i / 12) * Math.PI * 2) * 10
        const cumulativeFactor = i * 2
        let riskScore = baseRisk + seasonalFactor + cumulativeFactor
        riskScore = Math.min(100, Math.max(0, riskScore))

        let riskLevel: 'low' | 'medium' | 'high' = 'low'
        if (riskScore > 60) riskLevel = 'high'
        else if (riskScore > 30) riskLevel = 'medium'

        monthlyPredictions.push({
          month: i + 1,
          riskScore: Math.round(riskScore * 10) / 10,
          riskLevel,
          predictedWaterLevel: Math.round((20 - riskScore * 0.15) * 10) / 10,
          predictedSubsidence: Math.round((riskScore * 0.2) * 10) / 10
        })
      }

      const pumpingReductionTarget = dp.plannedVolume > dp.redLineVolume
        ? Math.round((dp.plannedVolume - dp.redLineVolume) * 1.2)
        : 0

      return {
        districtCode: dp.districtCode,
        districtName: dp.districtName,
        plannedVolume: dp.plannedVolume,
        redLineVolume: dp.redLineVolume,
        overVolume: Math.max(0, dp.plannedVolume - dp.redLineVolume),
        overRatio: Math.round(overRatio * 1000) / 10,
        overallRisk: dp.predictedRisk,
        monthlyPredictions,
        recommendations: {
          pumpingReductionTarget,
          suggestedRechargeWells: dp.predictedRisk === 'high' ? 3 : dp.predictedRisk === 'medium' ? 1 : 0,
          priority: dp.predictedRisk === 'high' ? 'urgent' : dp.predictedRisk === 'medium' ? 'normal' : 'low'
        }
      }
    })

    const highRiskCount = predictions.filter(p => p.overallRisk === 'high').length
    const mediumRiskCount = predictions.filter(p => p.overallRisk === 'medium').length
    const totalOverVolume = predictions.reduce((sum, p) => sum + p.overVolume, 0)

    res.json({
      success: true,
      data: {
        planId: plan.id,
        planTitle: `${plan.year}年${plan.regionName}开采计划风险预测`,
        predictions,
        summary: {
          totalDistricts: predictions.length,
          highRiskCount,
          mediumRiskCount,
          lowRiskCount: predictions.length - highRiskCount - mediumRiskCount,
          totalOverVolume,
          totalReductionTarget: predictions.reduce((sum, p) => sum + p.recommendations.pumpingReductionTarget, 0),
          totalRechargeWells: predictions.reduce((sum, p) => sum + p.recommendations.suggestedRechargeWells, 0)
        }
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取风险预测失败'
    })
  }
})

export default router
