/** Connect Command's Invoker to the existing, authenticated Firebase Facade. */
import { walletService } from './walletService'
import { WalletCommandInvoker } from '../patterns/walletCommands'

export const walletCommandInvoker = new WalletCommandInvoker(walletService)
