/** The address waiting for its 6-digit code, kept in this tab only. */
export const savePendingEmail = (email: string) => { try { sessionStorage.setItem('pending-email', email) } catch {} }
export const pendingEmail = () => { try { return sessionStorage.getItem('pending-email') ?? '' } catch { return '' } }
