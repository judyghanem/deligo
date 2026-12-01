// Authentication via the Milestone 2 login functions (4.3.d-g) and h_GetUserId.
import type {
  CustomerRegisterInput,
  PartnerRegisterInput,
  RiderRegisterInput,
  Role,
  SessionUser,
} from '@deligo/shared';
import { execProc, p, queryOne, scalar, type Params } from '../db/exec';
import { AppError, ensureOk } from '../errors/AppError';

// Fixed map - the function name never comes from user input.
const LOGIN_FUNCTION: Record<Role, string> = {
  customer: 'CustomerLoginValidation',
  partner: 'PartnerLoginValidation',
  rider: 'RiderLoginValidation',
  admin: 'AdminLoginValidation',
};

const ROLE_NOUN: Record<Role, string> = { customer: 'customer', partner: 'partner', rider: 'rider', admin: 'admin' };

/** The login functions return 0 for a wrong password, a wrong account type and an
 *  inactive (blacklisted) account alike, so the message must not claim which one. */
const wrongLogin = (role: Role) =>
  new AppError(401, {
    title: 'Wrong username or password',
    message: `That username and password don't match an active ${ROLE_NOUN[role]} account.`,
    fix: 'Check both fields and the account type tab above.',
  });

/** Returns the user id if the role's login function returns 1. */
export async function login(role: Role, username: string, password: string): Promise<number> {
  const WRONG_LOGIN = wrongLogin(role);
  const ok = await scalar<boolean | number>(`SELECT dbo.${LOGIN_FUNCTION[role]}(@u, @pw) AS v`, {
    u: p.str(username, 30),
    pw: p.str(password, 30),
  });
  if (!ok) throw WRONG_LOGIN; // the function returned 0 (spec: show "Wrong username or password")
  const userId = await scalar<number>('SELECT dbo.h_GetUserId(@u) AS v', { u: p.str(username, 30) });
  if (!userId) throw WRONG_LOGIN;
  return userId;
}

/** h_GetUserId: the id that currently owns this username (null if none). */
export async function userIdOf(username: string): Promise<number | null> {
  return scalar<number>('SELECT dbo.h_GetUserId(@u) AS v', { u: p.str(username, 30) });
}

/** Builds the header/session user from the role's profile helper. Null if the account no longer qualifies. */
export async function loadSessionUser(role: Role, userId: number): Promise<SessionUser | null> {
  const id = { id: p.int(userId) };
  switch (role) {
    case 'customer': {
      const r = await queryOne<{ customer_name: string; account_status: string }>(
        'SELECT customer_name, account_status FROM dbo.h_CustomerProfile(@id)',
        id,
      );
      if (!r || r.account_status !== 'Active') return null;
      return { userId, role, name: r.customer_name };
    }
    case 'partner': {
      const r = await queryOne<{ partner_name: string; account_status: string }>(
        'SELECT partner_name, account_status FROM dbo.h_PartnerProfile(@id)',
        id,
      );
      if (!r || r.account_status !== 'Active') return null;
      return { userId, role, name: r.partner_name };
    }
    case 'rider': {
      const r = await queryOne<{ rider_name: string; account_status: string }>(
        'SELECT rider_name, account_status FROM dbo.h_RiderProfile(@id)',
        id,
      );
      if (!r || r.account_status !== 'Active') return null;
      return { userId, role, name: r.rider_name };
    }
    case 'admin': {
      const r = await queryOne<{ admin_name: string; role: 'Super Admin' | 'Zone Admin'; zone_id: number | null; zone_name: string | null }>(
        'SELECT admin_name, role, zone_id, zone_name FROM dbo.h_AdminProfile(@id)',
        id,
      );
      if (!r) return null;
      return { userId, role, name: r.admin_name, adminRole: r.role, zoneId: r.zone_id, zoneName: r.zone_name };
    }
  }
}

function accountParams(i: CustomerRegisterInput | PartnerRegisterInput): Params {
  return {
    first_name: p.str(i.first_name, 30),
    middle_name: p.str(i.middle_name || null, 30),
    last_name: p.str(i.last_name, 30),
    username: p.str(i.username, 30),
    password: p.str(i.password, 30),
    email: p.str(i.email, 100),
    phone: p.char(i.phone, 11),
    dob: p.date(i.dob || null),
  };
}

export async function registerCustomer(i: CustomerRegisterInput) {
  const { rc } = await execProc('Customer_Register', accountParams(i));
  ensureOk('Customer_Register', rc);
}

export async function registerPartner(i: PartnerRegisterInput) {
  const { rc } = await execProc('Partner_Register', accountParams(i));
  ensureOk('Partner_Register', rc);
}

export async function registerRider(i: RiderRegisterInput) {
  const { rc } = await execProc('Rider_Register', {
    ...accountParams(i),
    vehicle_type: p.str(i.vehicle_type, 30),
    plate_no: p.str(i.plate_no, 15),
    license_no: p.str(i.license_no, 20),
    zone_id: p.int(i.zone_id),
  });
  ensureOk('Rider_Register', rc);
}
