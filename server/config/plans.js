// Every free-use limit, plan name and price lives here, so they can be changed in one place.
export const FREE_LIMITS = { analyses: 1, downloads: 1 };

// Guest analyses are deleted after this many hours unless they move into an account.
export const GUEST_ANALYSIS_HOURS = 24;
// How long a browser is remembered as a guest who already used the free analysis.
export const GUEST_COOKIE_DAYS = 30;
// Clearing cookies makes a new guest, so each IP address also has a daily limit.
export const GUEST_ANALYSES_PER_IP = 5;

export const PAYMENT_NOTICE =
  "Demo payment for a student project. No real money is taken and no card details are asked for or stored.";

export const PLANS = [
  { id: "monthly", name: "Monthly", price: 499, currency: "NPR", days: 30 },
  { id: "yearly", name: "Yearly", price: 4999, currency: "NPR", days: 365 }
];
