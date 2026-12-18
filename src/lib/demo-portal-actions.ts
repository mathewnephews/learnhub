/**
 * Stand-ins for the portal actions in `src/app/portal-actions.ts`, used by the static demo
 * build, which has no server. They accept every form and save nothing.
 * next.config.ts points `@/app/portal-actions` here when STATIC_DEMO is set.
 */
import type { FormState } from "@/app/actions";

const ok = async (): Promise<FormState> => ({ ok: true, demo: true });

export const requestLogin = ok;
export const confirmLogin = ok;
export const logout = ok;
export const saveOffer = ok;
export const createOffer = ok;
export const createSession = ok;
export const updateSession = ok;
export const deleteSession = ok;
export const setBookingPrice = ok;
export const saveProviderProfile = ok;
export const uploadDocument = ok;
export const changePlan = ok;
export const cancelPlan = ok;
export const approveApplication = ok;
export const rejectApplication = ok;
export const setProviderVisibility = ok;
export const saveProviderTerms = ok;
export const inviteUser = ok;
export const createCompany = ok;
export const reviewDocument = ok;
export const createInvoice = ok;
export const setInvoiceStatus = ok;
export const cancelBooking = ok;
export const updateComplaint = ok;
export const saveCompany = ok;
export const saveEmployee = ok;
export const relinkParticipants = ok;
export const fileComplaint = ok;
