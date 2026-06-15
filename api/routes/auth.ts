
import { Router, type Request, type Response } from 'express'
import { users, type User } from '../data/mockData.js'

const router = Router()

interface AuthSession {
  token: string
  userId: string
  createdAt: number
}

const sessions: Map<string, AuthSession> = new Map()

const generateToken = (): string => {
  return `token_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
}

const sanitizeUser = (user: User): Omit<User, 'password'> => {
  const { password, ...safeUser } = user
  return safeUser
}

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      res.status(400).json({
        success: false,
        error: '用户名和密码不能为空'
      })
      return
    }

    const user = users.find(u => u.username === username && u.password === password)

    if (!user) {
      res.status(401).json({
        success: false,
        error: '用户名或密码错误'
      })
      return
    }

    const token = generateToken()
    sessions.set(token, {
      token,
      userId: user.id,
      createdAt: Date.now()
    })

    res.json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user)
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '登录失败，请稍后重试'
    })
  }
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization
    const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null

    if (token) {
      sessions.delete(token)
    }

    res.json({
      success: true,
      message: '登出成功'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '登出失败'
    })
  }
})

router.get('/me', async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization
    const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null

    if (!token) {
      res.status(401).json({
        success: false,
        error: '未登录'
      })
      return
    }

    const session = sessions.get(token)
    if (!session) {
      res.status(401).json({
        success: false,
        error: '登录已过期，请重新登录'
      })
      return
    }

    const user = users.find(u => u.id === session.userId)
    if (!user) {
      res.status(401).json({
        success: false,
        error: '用户不存在'
      })
      return
    }

    res.json({
      success: true,
      data: sanitizeUser(user)
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取用户信息失败'
    })
  }
})

export default router
