import { Request, Response } from 'express'
import { getAccounts } from '@services/accountService'

export const getAccountsController = (req: Request, res: Response) => {
  res.json(getAccounts())
}
