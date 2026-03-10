import { httpsCallable } from 'firebase/functions'
import { functions } from '../firebase'

export const blockchainService = {
  async generatePermitParams(contractAddress, amount, walletAddress) {
    const fn = httpsCallable(functions, 'generatePermitParams')
    const result = await fn({ contractAddress, amount, walletAddress })
    return result.data
  },

  async generateTransactionParams(contractAddress, walletAddress, functionName, params) {
    const fn = httpsCallable(functions, 'generateTransactionParams')
    const result = await fn({ contractAddress, walletAddress, functionName, params })
    return result.data
  },

  async relayTransaction(functionSignature, contractAddress, walletAddress, sigR, sigS, sigV) {
    const fn = httpsCallable(functions, 'relayTransaction')
    const result = await fn({ functionSignature, contractAddress, walletAddress, sigR, sigS, sigV })
    return result.data
  },
}
