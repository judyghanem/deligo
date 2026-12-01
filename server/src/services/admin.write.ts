// Admin actions (requirement 3.2). Each one calls its Milestone 2 procedure with the
// admin id from the session; the procedure decides (zone rights, status rules) and
// its return code becomes a friendly message through ensureOk().
import type { AdminCreateInput, AdminVoucherInput, AdminZoneInput } from '@deligo/shared';
import { execProc, p } from '../db/exec';
import { ensureOk } from '../errors/AppError';

/* ------------------------------------------------------------------ businesses */

export async function approveBusiness(adminId: number, businessId: number) {
  const { rc } = await execProc('Approve_Business', { business_id: p.int(businessId), admin_id: p.int(adminId) });
  ensureOk('Approve_Business', rc);
}

export async function rejectBusiness(adminId: number, businessId: number) {
  const { rc } = await execProc('Reject_Business', { business_id: p.int(businessId), admin_id: p.int(adminId) });
  ensureOk('Reject_Business', rc);
}

export async function suspendBusiness(adminId: number, businessId: number, reason: string) {
  const { rc } = await execProc('Suspend_Business', { business_id: p.int(businessId), admin_id: p.int(adminId), reason: p.str(reason, 255) });
  ensureOk('Suspend_Business', rc);
}

export async function reinstateBusiness(superAdminId: number, businessId: number) {
  const { rc } = await execProc('Reinstate_Business', { business_id: p.int(businessId), super_admin_id: p.int(superAdminId) });
  ensureOk('Reinstate_Business', rc);
}

/* ------------------------------------------------------------------ customers & vouchers */

export async function issueVoucher(adminId: number, i: AdminVoucherInput) {
  const { rc } = await execProc('Issue_Voucher', {
    customer_id: p.int(i.customer_id),
    promo_code: p.str(i.promo_code, 30),
    is_percentage: p.bit(i.is_percentage),
    amount: p.money(i.amount),
    expiry_date: p.date(i.expiry_date),
    admin_id: p.int(adminId),
  });
  ensureOk('Issue_Voucher', rc);
}

export async function blacklistCustomer(adminId: number, customerId: number, reason: string) {
  const { rc } = await execProc('Blacklist_Customer', { customer_id: p.int(customerId), admin_id: p.int(adminId), reason: p.str(reason, 255) });
  ensureOk('Blacklist_Customer', rc);
}

export async function liftBlacklist(adminId: number, customerId: number) {
  const { rc } = await execProc('Lift_Customer_Blacklist', { customer_id: p.int(customerId), admin_id: p.int(adminId) });
  ensureOk('Lift_Customer_Blacklist', rc);
}

/* ------------------------------------------------------------------ admins & zones (Super Admin) */

export async function createAdmin(superAdminId: number, i: AdminCreateInput) {
  const { rc } = await execProc('Create_Admin', {
    first_name: p.str(i.first_name, 30),
    middle_name: p.str(i.middle_name || null, 30),
    last_name: p.str(i.last_name, 30),
    username: p.str(i.username, 30),
    password: p.str(i.password, 30),
    email: p.str(i.email, 100),
    phone: p.char(i.phone, 11),
    dob: p.date(i.dob || null),
    role: p.str(i.role, 20),
    // A Super Admin has no zone; the form hides the picker, this keeps a stale value out.
    zone_id: p.int(i.role === 'Zone Admin' && typeof i.zone_id === 'number' ? i.zone_id : null),
    super_admin_id: p.int(superAdminId),
  });
  ensureOk('Create_Admin', rc);
}

export async function assignAdminZone(superAdminId: number, adminId: number, zoneId: number) {
  const { rc } = await execProc('Assign_Admin_Zone', { admin_id: p.int(adminId), zone_id: p.int(zoneId), super_admin_id: p.int(superAdminId) });
  ensureOk('Assign_Admin_Zone', rc);
}

export async function createZone(superAdminId: number, i: AdminZoneInput) {
  const { rc } = await execProc('Create_Zone', { zone_name: p.str(i.zone_name, 50), delivery_fee: p.money(i.delivery_fee), super_admin_id: p.int(superAdminId) });
  ensureOk('Create_Zone', rc);
}

export async function updateZoneFee(superAdminId: number, zoneId: number, fee: number) {
  const { rc } = await execProc('Update_Zone_Fee', { zone_id: p.int(zoneId), new_fee: p.money(fee), super_admin_id: p.int(superAdminId) });
  ensureOk('Update_Zone_Fee', rc);
}
