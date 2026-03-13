import { ENV } from '../constants'

let appKitInstance = null
let initPromise = null

/**
 * Singleton AppKit helper matching Flutter's ReownHelper.
 * Initializes once and reuses the same instance.
 */
export const reownHelper = {
  async getAppKit() {
    if (appKitInstance) return appKitInstance

    // Prevent multiple concurrent initializations
    if (initPromise) return initPromise

    initPromise = (async () => {
      const { createAppKit } = await import('@reown/appkit')
      const { EthersAdapter } = await import('@reown/appkit-adapter-ethers')
      const { polygonAmoy, polygon } = await import('@reown/appkit/networks')

      appKitInstance = createAppKit({
        adapters: [new EthersAdapter()],
        networks: [polygonAmoy, polygon],
        defaultNetwork: polygonAmoy,
        projectId: ENV.APPKIT_PROJECT_ID,
        metadata: {
          name: 'SpectraVen',
          description: 'Event Planning App',
          url: window.location.origin,
          icons: ['https://www.chaparral.ai/_next/static/media/speed3.f6f8d937.png'],
        },
        features: {
          socials: false,
        },
      })

      return appKitInstance
    })()

    try {
      const result = await initPromise
      return result
    } catch (err) {
      // Reset on failure so next attempt can retry
      initPromise = null
      appKitInstance = null
      throw err
    }
  },

  /**
   * Open the AppKit modal and return the connected address.
   * Resolves when user connects, rejects on close without connecting.
   */
  async connectWallet() {
    const appKit = await this.getAppKit()

    return new Promise((resolve, reject) => {
      let resolved = false

      const unsubState = appKit.subscribeState((state) => {
        if (state.selectedNetworkId && state.address && !resolved) {
          resolved = true
          unsubState?.()
          resolve(state.address)
        }
      })

      // Also subscribe to modal close events
      const unsubEvents = appKit.subscribeEvents((event) => {
        if (event?.data?.event === 'MODAL_CLOSE' && !resolved) {
          // Give a small delay — state update may arrive just after modal close
          setTimeout(() => {
            if (!resolved) {
              resolved = true
              unsubEvents?.()
              unsubState?.()
              reject(new Error('cancelled'))
            }
          }, 500)
        }
      })

      appKit.open()
    })
  },

  /**
   * Open the AppKit account modal (for already connected users).
   */
  async openAccount() {
    const appKit = await this.getAppKit()
    await appKit.open({ view: 'Account' })
  },
}