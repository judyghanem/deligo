// Central return-code -> message map (requirement 3.1.a, Table 3.1).
// Keyed by PROCEDURE + CODE, because the same code means different things in
// different procedures (e.g. -4 from Cancel_Order vs -4 from Add_To_Cart).
// Each message is written from the checks the procedure actually performs in
// milestone3base.sql. Where one code covers several checks, the message names
// them all, or the service passes a `hint` chosen from the request context
// (e.g. which payment method the user picked) to select the precise wording.
import type { ProcName } from '../db/procedures';

export type FriendlyMessage = { title: string; message: string; fix?: string };
type CodeMap = Partial<Record<number, FriendlyMessage | ((hint?: string) => FriendlyMessage)>>;

/** Fallback per code when a procedure has no specific entry. */
const GENERIC: Record<number, FriendlyMessage> = {
  [-1]: { title: 'Please check your input', message: 'Some of the details are missing or not valid.', fix: 'Review the highlighted fields and try again.' },
  [-2]: { title: 'Already exists', message: 'This already exists, so it was not added again.', fix: 'Use a different value.' },
  [-3]: { title: 'Not allowed', message: 'Your account is not allowed to do this.', fix: 'If you think this is a mistake, contact support.' },
  [-4]: { title: 'Not possible right now', message: 'The current status does not allow this action.', fix: 'Refresh the page to see the latest status.' },
  [-5]: { title: 'Outside your zone', message: 'This does not deliver to your active address.', fix: 'Change your active address or choose another business.' },
  [-6]: { title: 'Limit reached', message: 'You went over the allowed limit.', fix: 'Lower the amount and try again.' },
  [-7]: { title: 'Payment problem', message: 'The payment cannot be made.', fix: 'Choose another payment method.' },
  [-8]: { title: 'No rider available', message: 'No rider is available in your zone right now.', fix: 'Try again in a few minutes.' },
  [-9]: { title: 'Nothing to process', message: 'There is nothing to process.', fix: 'Add something first, then try again.' },
};

const accountRegister: CodeMap = {
  [-1]: { title: 'Please check your details', message: 'First name, last name, username, password and email are required. The phone must be 11 digits and the date of birth cannot be in the future.', fix: 'Fix the highlighted fields and try again.' },
  [-2]: { title: 'Account already exists', message: 'That username or email is already registered.', fix: 'Choose another username or email, or log in instead.' },
};

const businessDecision = (verb: string): CodeMap => ({
  [-1]: { title: 'Business not found', message: 'This business no longer exists.', fix: 'Refresh the list.' },
  [-3]: { title: 'Outside your zone', message: `You can only ${verb} businesses in your own zone.`, fix: 'Ask the Super Admin or the admin of that zone.' },
  [-4]: { title: 'Already decided', message: `Only Pending businesses can be ${verb === 'approve' ? 'approved' : 'rejected'}. This one was already handled.`, fix: 'Refresh the list to see its current status.' },
});

export const RETURN_CODE_MESSAGES: Partial<Record<ProcName, CodeMap>> = {
  Customer_Register: accountRegister,
  Partner_Register: accountRegister,
  Rider_Register: {
    [-1]: { title: 'Please check your details', message: 'All required fields, the vehicle type, plate number, license number and zone must be filled in. The phone must be 11 digits.', fix: 'Fix the highlighted fields and try again.' },
    [-2]: { title: 'Already registered', message: 'That username, email, plate number or license number is already registered.', fix: 'Check your details, or log in if you already have an account.' },
  },
  Change_Password: {
    [-1]: { title: 'Password not changed', message: 'Your current password is wrong, the new passwords do not match, or the new password is the same as the old one.', fix: 'Check the three fields and try again.' },
  },

  // ---- Admin -------------------------------------------------------------------------
  Create_Admin: {
    [-3]: { title: 'Super Admins only', message: 'Only a Super Admin can create admins.' },
    [-1]: { title: 'Please check the details', message: 'A Zone Admin needs a zone, and a Super Admin must not have one. Required account fields must be filled in and the phone must be 11 digits.', fix: 'Fix the highlighted fields and try again.' },
    [-2]: { title: 'Account already exists', message: 'That username or email is already registered.', fix: 'Choose another username or email.' },
  },
  Approve_Business: businessDecision('approve'),
  Reject_Business: businessDecision('reject'),
  Suspend_Business: {
    [-1]: { title: 'A reason is required', message: 'Write the reason for the suspension. The partner will see it.', fix: 'Add a reason and try again.' },
    [-3]: { title: 'Outside your zone', message: 'You can only suspend businesses in your own zone.' },
    [-4]: { title: 'Not active', message: 'Only Active businesses can be suspended.', fix: 'Refresh the list to see its current status.' },
  },
  Reinstate_Business: {
    [-1]: { title: 'Business not found', message: 'This business no longer exists.' },
    [-3]: { title: 'Super Admins only', message: 'Only a Super Admin can reinstate a suspended business.' },
    [-4]: { title: 'Not suspended', message: 'Only Suspended businesses can be reinstated.', fix: 'Refresh the list.' },
  },
  Create_Zone: {
    [-3]: { title: 'Super Admins only', message: 'Only a Super Admin can create zones.' },
    [-1]: { title: 'Please check the zone', message: 'The zone needs a name and a delivery fee of 0 or more.' },
    [-2]: { title: 'Zone already exists', message: 'A zone with this name already exists.', fix: 'Choose another name.' },
  },
  Update_Zone_Fee: {
    [-3]: { title: 'Super Admins only', message: 'Only a Super Admin can change delivery fees.' },
    [-1]: { title: 'Invalid fee', message: 'The delivery fee must be 0 or more.', fix: 'Enter a valid amount.' },
  },
  Assign_Admin_Zone: {
    [-3]: { title: 'Super Admins only', message: 'Only a Super Admin can move admins between zones.' },
    [-1]: { title: 'Cannot assign', message: 'Only Zone Admins can be assigned to a zone, and the zone must exist.', fix: 'Pick a Zone Admin and a zone from the lists.' },
  },
  Issue_Voucher: {
    [-3]: { title: 'Cannot issue voucher', message: 'This customer is blacklisted, so no voucher can be issued to them.' },
    [-1]: { title: 'Please check the voucher', message: 'The promo code, amount and expiry date are required. A percentage must be between 1 and 100, and the expiry date cannot be in the past.', fix: 'Fix the highlighted fields and try again.' },
    [-2]: { title: 'Promo code taken', message: 'This promo code already exists.', fix: 'Choose another code.' },
  },
  Blacklist_Customer: {
    [-1]: { title: 'A reason is required', message: 'Write why this customer is being blacklisted.', fix: 'Add a reason and try again.' },
    [-3]: { title: 'Outside your zone', message: 'You can only blacklist customers who have an address in your zone.' },
    [-4]: { title: 'Already blacklisted', message: 'This customer is already blacklisted.' },
  },
  Lift_Customer_Blacklist: {
    [-3]: { title: 'Not your blacklist', message: 'Only the admin who blacklisted this customer can lift it.' },
    [-4]: { title: 'Not blacklisted', message: 'This customer is not blacklisted.', fix: 'Refresh the list.' },
  },

  // ---- Partner -----------------------------------------------------------------------
  Register_Business: {
    [-3]: { title: 'Partners only', message: 'Only partner accounts can register a business.' },
    [-1]: { title: 'Please check the business details', message: 'Name, zone, opening and closing hours and a delivery time above 0 are required. Restaurants need a cuisine and food category; pharmacies need a pharmacy type. The phone must be 11 digits.', fix: 'Fix the highlighted fields and try again.' },
    [-2]: { title: 'You already have a business', message: 'Each partner has one business. You can register again only if it was Rejected.' },
  },
  Update_Business_Info: {
    [-1]: { title: 'Please check the details', message: 'The phone number must be exactly 11 digits.' },
    [-2]: { title: 'Phone already listed', message: 'This phone number is already on your business.', fix: 'Enter a different number.' },
  },
  Upsert_Product: {
    [-1]: { title: 'Please check the product', message: 'Name, category and a price above 0 are required. If the product has a discount, the price must stay at least twice the discount.', fix: 'Fix the highlighted fields, or lower the discount first.' },
    [-3]: { title: 'Not your product', message: 'You can only edit products of your own business.' },
    [-4]: { title: 'Business suspended', message: 'Your business is suspended, so products cannot be added or edited.', fix: 'Contact the platform to resolve the suspension.' },
  },
  Toggle_Product_Status: {
    [-1]: { title: 'Product not found', message: 'This product no longer exists.' },
    [-4]: { title: 'Business suspended', message: 'Products cannot be reactivated while your business is suspended.' },
  },
  Set_Product_Promotion: {
    [-1]: { title: 'Discount too large', message: 'The discount must be between 0 and 50% of the price.', fix: 'Enter a smaller amount.' },
  },

  // ---- Customer ----------------------------------------------------------------------
  Add_Customer_Address: {
    [-1]: { title: 'Please check the address', message: 'Write the address and choose its zone.' },
  },
  Update_Delete_Customer_Address: {
    [-1]: { title: 'Please check the address', message: 'Write the address and choose its zone.' },
    [-3]: { title: 'Not your address', message: 'You can only change your own addresses.' },
    [-4]: (hint) =>
      hint === 'Delete'
        ? { title: 'Address in use', message: 'This address cannot be deleted because a cart or an order was made for it.', fix: 'Keep it, or edit it instead.' }
        : { title: 'Order on the way', message: 'This address has an order that is still on its way, so it cannot be changed now.', fix: 'Try again after the order is delivered.' },
  },
  Change_Active_Address: {
    [-3]: { title: 'Not your address', message: 'You can only choose one of your own addresses.' },
  },
  Add_Card: {
    [-1]: { title: 'Please check the card', message: 'The card number must be 16 digits, the holder name is required and the card must not be expired.', fix: 'Fix the highlighted fields and try again.' },
    [-2]: { title: 'Card already saved', message: 'This card is already saved on your account.' },
  },
  Create_Cart: {
    [-3]: { title: 'Account blocked', message: 'Your account is blacklisted, so you cannot create a cart.', fix: 'Contact support.' },
    [-1]: { title: 'No active address', message: 'You need an active address before shopping.', fix: 'Add an address in your profile.' },
    [-2]: { title: 'Cart already open', message: 'You already have an open cart for your active address.' },
  },
  Add_To_Cart: {
    [-1]: { title: 'Cannot add this item', message: 'The product or cart was not found, or the quantity is not valid.', fix: 'Refresh the page and try again.' },
    [-6]: { title: 'Quantity limit', message: 'You can order at most 10 of one product.', fix: 'Lower the quantity.' },
    [-4]: { title: 'Not available', message: 'This product is not available right now, or your cart belongs to a different address.', fix: 'Refresh the page, or choose another product.' },
    [-5]: { title: 'Outside your zone', message: 'This business does not deliver to your active address.', fix: 'Change your active address or choose another business.' },
  },
  Remove_From_Cart: {
    [-1]: { title: 'Item not in cart', message: 'This item is no longer in your cart.', fix: 'Refresh your cart.' },
    [-4]: { title: 'Cart not editable', message: 'This cart is not the open cart of your active address.', fix: 'Refresh your cart.' },
  },
  Checkout_Cart: {
    [-1]: (hint) =>
      hint === 'voucher'
        ? { title: 'Voucher not valid', message: 'This voucher does not exist or has expired.', fix: 'Choose another voucher or check out without one.' }
        : { title: 'Choose a payment method', message: 'Pick Cash, Card or Wallet to pay.', fix: 'Select a payment method.' },
    [-3]: (hint) =>
      hint === 'voucher'
        ? { title: 'Not your voucher', message: 'This voucher belongs to another customer.', fix: 'Choose one of your own vouchers.' }
        : { title: 'Account blocked', message: 'Your account is blacklisted, so you cannot check out.', fix: 'Contact support.' },
    [-4]: { title: 'Cart needs attention', message: 'A product in your cart is no longer available, a business is closed right now, the voucher was already used, or this cart is not for your active address.', fix: 'Review your cart, remove unavailable items or change the voucher, then try again.' },
    [-5]: { title: 'Outside your zone', message: 'A business in your cart does not deliver to your active address.', fix: 'Remove its items or change your active address.' },
    [-7]: (hint) =>
      hint === 'Wallet'
        ? { title: 'Not enough in your wallet', message: 'Your wallet balance is not enough for this order.', fix: 'Choose Cash or Card.' }
        : { title: 'Card cannot be used', message: 'Choose one of your saved cards that has not expired.', fix: 'Pick another card, add a new one, or pay with Cash.' },
    [-8]: { title: 'No rider available', message: 'No rider is available in your zone right now.', fix: 'Try again in a few minutes.' },
    [-9]: { title: 'Your cart is empty', message: 'Add products before checking out.' },
  },
  Cancel_Order: {
    [-1]: { title: 'Order not found', message: 'This order no longer exists.' },
    [-4]: { title: 'Cannot cancel', message: 'This order cannot be cancelled because it was already cancelled, or a part of it was already picked up.' },
  },
  Reorder: {
    [-1]: { title: 'Order not found', message: 'This order no longer exists.' },
    [-3]: { title: 'Cannot reorder', message: 'Your account is blacklisted, or that address is not yours.', fix: 'Pick one of your own addresses.' },
    [-5]: { title: 'Different zone', message: 'You can only reorder to an address in the same zone as the original order.', fix: 'Pick an address in that zone.' },
    [-2]: { title: 'Cart already open', message: 'That address already has an open cart.', fix: 'Check out or empty that cart first, or pick another address.' },
    [-9]: { title: 'Nothing to reorder', message: 'None of the products from this order are available right now.' },
  },
  Submit_Feedback: {
    [-1]: { title: 'Please check your feedback', message: 'A headline and a rating from 1 to 5 are required.' },
    [-4]: { title: 'Not delivered yet', message: 'You can leave feedback once this part of the order is delivered.' },
    [-2]: { title: 'Feedback already sent', message: 'You already left feedback for this part of the order.' },
  },
  Rate_Rider: {
    [-1]: { title: 'Choose a rating', message: 'Rate the rider from 1 to 5 stars.' },
    [-4]: { title: 'Not delivered yet', message: 'You can rate the rider once this part of the order is delivered.' },
    [-2]: { title: 'Already rated', message: 'You already rated the rider for this delivery.' },
  },
  Toggle_Favorite: {
    [-1]: { title: 'Not found', message: 'This item no longer exists.' },
  },

  // ---- Rider -------------------------------------------------------------------------
  Set_Rider_Availability: {
    [-1]: { title: 'Choose your status', message: 'Pick Online or Offline.' },
  },
  Mark_Picked_Up: {
    [-1]: { title: 'Delivery not found', message: 'This delivery no longer exists.' },
    [-4]: { title: 'Already picked up', message: 'This delivery is not waiting for pickup any more. It was picked up or cancelled.', fix: 'Refresh your deliveries.' },
  },
  Mark_Delivered: {
    [-1]: { title: 'Delivery not found', message: 'This delivery no longer exists.' },
    [-4]: { title: 'Pick it up first', message: 'Mark the delivery as picked up before marking it delivered.', fix: 'Tap Picked up first.' },
  },
};

export function friendlyMessage(proc: ProcName, code: number, hint?: string): FriendlyMessage {
  const entry = RETURN_CODE_MESSAGES[proc]?.[code];
  if (entry) return typeof entry === 'function' ? entry(hint) : entry;
  return (
    GENERIC[code] ?? {
      title: 'Something went wrong',
      message: 'We could not complete this action.',
      fix: 'Please try again.',
    }
  );
}
