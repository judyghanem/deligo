// Allow-list of the Milestone 2 procedures the website may execute.
// execProc() only accepts these names, so no other procedure can ever be called.
export const PROCEDURES = [
  // 4.3 accounts
  'Customer_Register',
  'Partner_Register',
  'Rider_Register',
  'Change_Password',
  // 4.4 admin
  'Create_Admin',
  'Approve_Business',
  'Reject_Business',
  'Suspend_Business',
  'Reinstate_Business',
  'Create_Zone',
  'Update_Zone_Fee',
  'Assign_Admin_Zone',
  'Issue_Voucher',
  'Blacklist_Customer',
  'Lift_Customer_Blacklist',
  // 4.5 partner
  'Register_Business',
  'Update_Business_Info',
  'Upsert_Product',
  'Toggle_Product_Status',
  'Set_Product_Promotion',
  // 4.6 customer
  'Add_Customer_Address',
  'Update_Delete_Customer_Address',
  'Change_Active_Address',
  'Add_Card',
  'Create_Cart',
  'Add_To_Cart',
  'Remove_From_Cart',
  'Checkout_Cart',
  'Cancel_Order',
  'Reorder',
  'Submit_Feedback',
  'Rate_Rider',
  'Toggle_Favorite',
  // 4.7 rider
  'Set_Rider_Availability',
  'Mark_Picked_Up',
  'Mark_Delivered',
] as const;

export type ProcName = (typeof PROCEDURES)[number];
