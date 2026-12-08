# Referral Program Plan

**Status:** Draft for review  
**Service:** Ankidz Edit document editing and formatting  
**Primary channel:** WhatsApp  
**Initial operating mode:** Manual pilot

## 1. Goal

Bring in new, qualified document editing customers through trusted customer recommendations while keeping the total reward cost within each order's gross margin.

## 2. Draft offer and reward choice

- The new customer receives a first-order discount after the referral code is checked.
- The preferred starting option, based on the owner's stated choice, is non-cash credit for the referrer.
- Consider e-wallet cashback or a choice between cash and credit as an alternative for customers who may not need another editing order.
- Any referrer reward is earned only after the referred order is paid in full and delivered.
- Keep percentages or fixed amounts, caps, and minimum order value configurable until prices and margins are reviewed.

The reward type is not final. Gemini's suggestion that cashback may convert better is a reasonable hypothesis for thesis customers who may be finished after one order, but it has not been measured for Ankidz Edit. Compare the options against net contribution and administration effort before choosing or offering both. If testing two options, record which offer each referrer saw and avoid changing other terms at the same time.

## 3. Customer flow

1. At final file delivery, send a short thank-you, unique referral code, and a separate ready-to-forward WhatsApp bubble while the customer has just received the completed work.
2. The new customer starts a WhatsApp conversation and shares the code while requesting a quote.
3. The operator checks that the code is active and that the new customer's phone number has no previous paid order.
4. Add the referral to the private operations tracker and prepare the quote with the eligible first-order discount.
5. When the referred order is paid in full and delivered, mark it eligible and issue the approved referrer reward.
6. Confirm the reward to the referrer in WhatsApp and record when it is paid, redeemed, or expires, as applicable.

### Ready-to-forward message

Keep one self-contained bubble that the customer can forward without rewriting it. Replace all bracketed fields only after the offer rules and business WhatsApp number are approved:

> Butuh bantuan format skripsi atau jurnal? Chat Ankidz Edit di [tautan WhatsApp]. Sebutkan kode [KODE REFERRAL] untuk mendapat [DISKON PELANGGAN BARU]. Teman yang membagikan kode ini akan mendapat [KREDIT / REWARD REFERRER] setelah pesananmu selesai. Berlaku untuk pelanggan baru, minimum order [NILAI], sampai [TANGGAL].

The delivery message should come first, then this forwardable bubble as its own message. The business should also send the referrer a separate confirmation when the reward is earned.

## 4. Proposed rules to confirm

- **New customer:** The phone number has no previous paid Ankidz Edit order.
- **One referrer:** Each referred customer can use one valid referral code. Do not combine referral codes with other promotions unless explicitly allowed.
- **Self-referrals:** The referrer's and referred customer's phone numbers must differ. Review suspicious duplicate or coordinated claims manually.
- **Minimum order:** Set a minimum eligible order value so small jobs do not consume the margin.
- **Reward trigger:** The approved referrer reward is issued after full payment and delivery, not at inquiry or quote stage.
- **Cancellation or refund:** No credit is earned for cancelled or unpaid work. Define how to reverse a credit if a delivered order is later refunded.
- **Credit use:** If credit is selected, define whether it is non-cash, non-transferable, and applied to a later eligible order. If cashback is selected, document the payment method, payout timing, and recipient verification.
- **Expiry:** Choose a validity period before launch. Gemini suggests 60–90 days; test this against the service's repeat-order cycle.
- **Attribution window:** Decide how long a referral code remains eligible after it is issued.

## 5. Reward economics

Do not set final reward values until the team reviews typical order prices and gross margins by service type. Compare a capped percentage with a fixed credit, and confirm that the combined new-customer discount and referrer credit leave an acceptable contribution after direct labor and other order costs.

Gemini proposed these example ranges for consideration, not approval:

- New-customer discount: 10%–15%, or a fixed amount such as Rp15,000.
- Referrer credit: Rp20,000–Rp30,000.
- Minimum order example: Rp50,000.
- Code validity example: 60–90 days.

These figures need to be checked against actual Ankidz Edit pricing and margins before they appear in customer messages.

## 6. Manual pilot

The pilot does not depend on GitHub or a software build. Use WhatsApp Business quick replies and a private operations tracker. Suggested quick replies are `/refsend` for the handover thank-you plus forwardable message, and `/refpaid` for the reward confirmation. The tracker should contain only information staff need to administer the offer:

- Referral code and issue date
- Referrer name and WhatsApp number
- Referred customer's name and WhatsApp number
- New order ID, order value, and service type
- Code validation and first-time-customer check
- Discount applied
- Payment and delivery dates
- Reward type, amount, issue or payout date, redemption, and expiry where applicable
- Referrer reward option offered or selected, if alternatives are tested
- Exception or review note

Do not put names, phone numbers, invoices, or customer documents in this GitHub repository. Store operational records in a restricted business file or system with access limited to staff who handle orders.

Run a short pilot, review actual conversion and reward cost, and extend the pilot if there are too few completed referrals to judge the offer. Change one reward rule at a time where practical so the result remains interpretable.

## 7. Measures for the pilot review

- Valid referral codes shared and used
- Referred inquiries that become paid, delivered orders
- First-order conversion rate for referred leads
- Average referred order value by service type
- Discount and credit cost per completed referred order
- Contribution after direct order costs and referral rewards
- Credit redemption rate and repeat-order rate
- Time spent administering referrals
- Invalid, duplicate, cancelled, or refunded claims

Do not judge success on referral volume alone. The program should add profitable orders without creating excessive manual work.

## 8. Phases

### Phase 0: Confirm the rules

Review service prices and margins, select the discount and credit structure, set the minimum order, attribution and expiry periods, and approve customer-facing wording.

### Phase 1: Run the manual pilot

Assign codes, use WhatsApp Business quick replies, record referrals in a restricted tracker, and review the measures above.

### Phase 2: Decide whether to automate

The GitHub repository supports shared planning and review; it is not required to operate the manual pilot. Automate only after the pilot shows that the offer is profitable and manual tracking is a real operational burden. Possible future components include code generation, eligibility checks, reward balances, and staff reporting. A public referral page is optional and should not be built unless WhatsApp-only sharing proves insufficient.

## 9. Decisions needed before launch

1. Fixed amount or percentage for the new-customer discount, including any cap.
2. Fixed amount or percentage for the referrer reward, including any cap.
3. Whether the referrer receives credit only, e-wallet cashback, or a choice between the two.
4. Minimum order value for the offer.
5. Credit expiry and referral-code attribution window.
6. Whether a reward can be combined with other promotions.
7. Pilot duration and who will own daily tracking.
8. Refund and reward-reversal policy.

