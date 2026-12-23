# Apni Qeemat (اپنی قیمت)

**See what your work really pays you per hour.**

## Quaid's principle
**Hard work, self-reliance and fair economic opportunity.** What we built differently because of it:

- **Hard work:** her hours are counted in every price. One stitch on the price tag is one hour, and only the hours paid at her rate are coloured.
- **Self-reliance:** she sets her own hourly rate. The app warns her about low prices but never blocks her. The middleman needs no account, so she does not need his permission to use it.
- **Fair opportunity:** buyers order straight from the maker, and there is no commission.

## Why it looks like this
The design comes from phulkari, embroidery done by hand in Punjab: madder-red cloth and marigold silk. On her results, **green means fairly paid**. An hour that is not paid at her rate stays pale, so she can see the gap before reading a word.

## The problem
Many women in Pakistan stitch and embroider at home and are paid per piece. They do not see what that means per hour, so it is hard to judge or negotiate a middleman's offer. They also have few direct buyers and often no clear record of money owed.

About 3.59 million women in Pakistan did home-based work in 2017/18 ([WIEGO Statistical Brief No. 26](https://wiego.org/wp-content/uploads/2021/02/WIEGO_Statistical_Brief_N26_Pakistan_final.pdf)).

**Example (made up):** Saima is offered Rs 500 for a suit. Materials cost her Rs 200 and it takes 8 hours. Her real pay is **Rs 37.50 per hour**.

## Our solution
An Urdu-first web app that follows one path:

**Check an offer → ask for a fair price → list a product → accept a direct order → track the payment**

## Who benefits
- **Main user:** women in Lahore who stitch or embroider at home for piece-rate pay.
- **Supporting user:** families, students and small boutiques who want handmade clothes at a clear price.

## How to test it
**Run it:** open `app/index.html` in a browser. There is nothing to install. To test offline mode too, run `python -m http.server 8000` inside `app` and open `http://localhost:8000`.

**Demo logins** (or register your own account under **Log in**):

| Role | Username | PIN | What you see |
|---|---|---|---|
| Business owner | `saima` | `1234` | Orders, products and khata |
| Buyer | `hina` | `1234` | Her own orders, their status and what is left to pay |

Checking an offer and browsing the shop need no account.

The app opens in Urdu. Press **English** at the top to switch.

1. **Check offer:** the Rs 500 example is already filled in. Change the numbers, or choose "Middleman" for who pays for materials.
2. Press **Ask for a better price** to see the Urdu reply. The app never sends it for you.
3. **Fair price:** change the hours, rate and profit, then press **List it at this price** and log in or register as a business owner.
4. In the product form, type a very low price to see the warning.
5. **Shop:** open "Phool embroidered suit" and send an order. Keep the code you get.
6. Log in as `saima`. **My work → Orders:** accept the order and enter an advance.
7. **My work → Khata:** the order is already there. Add a payment and see the balance change.
8. **Shop → Track my order:** enter the code to see the maker's answer on a Sent, Accepted, Completed timeline. Or register as a buyer before ordering, and the order appears in **My orders** by itself.

**Reset demo** at the bottom of the page restores the sample data.

**Try it with two phones (needs a live link):**
1. Maker's phone: **My work → Products → Share**, and send the link to the buyer.
2. Buyer's phone: open the link, order, then press **Send to the maker**.
3. Maker's phone: open that link, log in and press **Add to my orders**. Accept it, then press **Tell the buyer**.
4. Buyer's phone: open the reply link to see the new status.

**Good to know:** this is a prototype with no server. Data is saved in each browser, and links carry a product, order or reply to another phone. A shared link shows a drawing instead of the maker's own photo. An order link contains the buyer's contact, so it should go only to the maker. Accounts are also saved only in that browser. They keep each person's screens separate but are not real security, so please do not use an important PIN. The next step is a shared online database with proper accounts.

**Built for slow internet:** the whole app is about 470 KB, including photos, has no outside requests and works offline after the first visit when hosted. Photos are shrunk before saving.

## Credits
- Plain HTML, CSS and JavaScript, with no libraries.
- Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Noto Nastaliq Urdu](https://github.com/notofonts/nastaliq), both under the SIL Open Font License (copies in `app/fonts`).
- Sample product photos come from Wikimedia Commons. We cropped them and made them smaller; the cropped versions keep the same licences:
  - Embroidered suit: [Josephine Powell, Wereldmuseum](https://commons.wikimedia.org/wiki/File:Collectie_NMvWereldculturen,_TM-3500-9,_Wit_geborduurd_vrouwenhemd._Josephine_Powell_Collection,_voor_1965.jpg), CC BY 4.0
  - Phulkari dupatta: [Chiswick Chap](https://commons.wikimedia.org/wiki/File:A_Phulkari_with_traditional_flower_pattern_on_unworked_background.jpg), CC BY-SA 4.0
  - Cushion cover: [Thilagalakshmi](https://commons.wikimedia.org/wiki/File:CUSHON_COVER-EMBROIDERY.JPG), CC BY-SA 4.0
  - Plain suit: [Pakwaseb](https://commons.wikimedia.org/wiki/File:Saraiki_Kurta.jpg), CC BY-SA 3.0
  - Sindhi dupatta: [Jainamishra, Wovensouls Collection](https://commons.wikimedia.org/wiki/File:Traditional_Sindh_Shawl_courtesy_the_Wovensouls_Collection,_Singapore.jpg), CC BY-SA 4.0
- The photos are only examples. The photographers and museums have no link to this project, and the pieces shown are not for sale.
- Icons, the bag drawing and the drawings for new products were made for this project in code.
- All shops, people and orders are made up. We use no quotes from the Quaid.
- AI use: Claude helped with brainstorming, visual design, code, testing and text. The app has no AI in it.
