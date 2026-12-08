# Referral Program Plan

**Status:** Draft for review  
**Service:** Ankidz Edit document editing and formatting  
**Primary channel:** WhatsApp  
**Initial operating mode:** Manual pilot

## 1. Goal

Bring in new, qualified document editing customers through trusted customer recommendations while keeping the total reward cost within each order's gross margin.

## 2. Draft offer and reward choice

- The new customer receives a first-order discount after the referral code is checked.
- Current working recommendation: e-wallet cashback for the referrer, because a thesis or journal formatting customer may have no later order where credit can be used.
- Store credit remains a reasonable alternative for customers likely to order later-stage editing or revisions.
- A choice of cashback or credit may be tested later if the extra administration and economics are acceptable.
- Any referrer reward is earned only after the referred order is paid in full and delivered.
- Keep percentages or fixed amounts, caps, and minimum order value configurable until prices and margins are reviewed.

The reward type and value are not approved. Cashback is the leading option to evaluate for the first pilot, not a proven winner. Check whether likely one-time customers prefer it and whether its cost fits the margin. The [reward model review](REWARD_MODEL_REVIEW.md) compares cashback, credit, and choice in more detail.

## 3. Customer flow

1. At final file delivery, send a short thank-you, unique referral code, and a separate ready-to-forward WhatsApp bubble while the customer has just received the completed work.
2. The new customer starts a WhatsApp conversation and shares the code while requesting a quote.
3. The operator checks that the code is active and that the new customer's phone number has no previous paid order.
4. Add the referral to the private operations tracker and prepare the quote with the eligible first-order discount.
5. When the referred order is paid in full and delivered, mark it eligible. Apply any established acceptance or refund-review period before payout if the service terms require one.
6. Issue the approved referrer reward, confirm it in WhatsApp, and record when it is paid, redeemed, or expires, as applicable.

### Ready-to-forward message

Keep one self-contained bubble that the customer can forward without rewriting it. Replace all bracketed fields only after the offer rules and business WhatsApp number are approved:

> Butuh bantuan format skripsi atau jurnal? Chat Ankidz Edit di [tautan WhatsApp]. Sebutkan kode [KODE REFERRAL] untuk mendapat [DISKON PELANGGAN BARU]. Teman yang membagikan kode ini akan mendapat [CASHBACK E-WALLET / REWARD REFERRER] setelah pesananmu lunas dan file selesai dikirim. Berlaku untuk pelanggan baru, minimum order [NILAI], sampai [TANGGAL].

The delivery message should come first, then this forwardable bubble as its own message. The business should also send the referrer a separate confirmation when the reward is earned.

## 4. Proposed rules to confirm

- **New customer:** The phone number has no previous paid Ankidz Edit order.
- **One referrer:** Each referred customer can use one valid referral code. Do not combine referral codes with other promotions unless explicitly allowed.
- **Self-referrals:** The referrer's and referred customer's phone numbers must differ. Review suspicious duplicate or coordinated claims manually.
- **Minimum order:** Set a minimum eligible order value so small jobs do not consume the margin.
- **Reward trigger:** The approved reward is issued after full payment and delivery, not at inquiry or quote stage. State the payout timing in the offer.
- **Cancellation or refund:** No reward is earned for cancelled or unpaid work. Define how to handle a refund after the referral reward has been issued.
- **Cashback:** Confirm supported e-wallets, payout owner, payout timing, and recipient verification. Collect payout details only when needed, in the restricted operations tracker.
- **Credit:** If selected, define whether it is non-cash, non-transferable, and limited to eligible future orders.
- **Expiry:** Set referral-code validity before launch. If credit is selected, set a separate credit-expiry period. Gemini's 60–90 day code suggestion is a starting point to review against the service's customer journey.
- **Attribution window:** Decide how long a referral code remains eligible after it is issued.

## 5. Reward economics

Do not set final reward values until the team reviews typical order prices and gross margins by service type. Compare fixed amounts with capped percentages. Confirm that the new-customer discount and referrer reward together leave an acceptable contribution after direct labor and other order costs. Include the full cashback amount as a cost when it is promised, even if payout happens later.

Gemini proposed these example ranges for consideration, not approval:

- New-customer discount: 10%–15%, or a fixed amount such as Rp15,000.
- E-wallet cashback: Rp15,000–Rp25,000.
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
- Reward type, amount, status, issue or payout date, redemption, and expiry where applicable
- Referrer reward option offered or selected, if alternatives are tested
- Exception or review note

Do not put names, phone numbers, invoices, or customer documents in this GitHub repository. Store operational records in a restricted business file or system with access limited to staff who handle orders.

Run a short pilot, review actual conversion and reward cost, and extend the pilot if there are too few completed referrals to judge the offer. Change one reward rule at a time where practical so the result remains interpretable.

## 7. Measures for the pilot review

- Valid referral codes shared and used
- Referred inquiries that become paid, delivered orders
- First-order conversion rate for referred leads
- Average referred order value by service type
- Discount and referrer reward cost per completed referred order
- Contribution after direct order costs and referral rewards
- Credit redemption rate if offered, cashback payout completion, and repeat-order rate
- Time spent administering referrals
- Invalid, duplicate, cancelled, or refunded claims

Do not judge success on referral volume alone. The program should add profitable orders without creating excessive manual work.

## 8. Phases

### Phase 0: Confirm the rules

Review service prices, margins, repeat-order patterns, and payout operations. Select the discount and referrer reward, set the minimum order, attribution and expiry periods, and approve customer-facing wording.

### Phase 1: Run the manual pilot

Assign codes, use WhatsApp Business quick replies, record referrals in a restricted tracker, and review the measures above.

### Phase 2: Decide whether to automate

The GitHub repository supports shared planning and review; it is not required to operate the manual pilot. Automate only after the pilot shows that the offer is profitable and manual tracking is a real operational burden. Possible future components include code generation, eligibility checks, reward balances, and staff reporting. A public referral page is optional and should not be built unless WhatsApp-only sharing proves insufficient.

## 9. Decisions needed before launch

1. Fixed amount or percentage for the new-customer discount, including any cap.
2. Fixed amount or percentage for the referrer reward, including any cap.
3. Whether the first pilot uses e-wallet cashback, store credit, or a choice between the two.
4. Minimum order value for the offer.
5. Referral-code attribution window and, if applicable, credit expiry.
6. Whether a reward can be combined with other promotions.
7. Pilot duration and who will own daily tracking.
8. Refund and reward-reversal policy.

