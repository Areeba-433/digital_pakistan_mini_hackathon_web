# Apni Qeemat (اپنی قیمت)

**See what your work really pays you per hour.**

## Quaid's principle
**Hard work, self-reliance and fair economic opportunity.** What we built differently because of it:

- **Hard work:** her hours are counted in every price. One bar on the price tag is one hour (we call it a stitch on sewn items), and only the hours paid at her rate are coloured.
- **Self-reliance:** she sets her own hourly rate. The app warns her about low prices but never blocks her. The middleman needs no account, so she does not need his permission to use it.
- **Fair opportunity:** buyers order straight from the maker, and there is no commission. Buyers see the price and her hours of work; only she sees her costs and profit.

## Why it looks like this
The design comes from phulkari, embroidery done by hand in Punjab: madder-red cloth and marigold silk. On her results, **green means fairly paid**. An hour that is not paid at her rate stays pale, so she can see the gap before reading a word.

## The problem
Many women in Pakistan run small businesses from home: they stitch, embroider, make utensils and handicrafts, string jewellery or cook. Many are paid per piece. They do not see what that means per hour, so it is hard to judge or negotiate a middleman's offer. They also have few direct buyers and often no clear record of money owed.

About 3.59 million women in Pakistan did home-based work in 2017/18 ([WIEGO Statistical Brief No. 26](https://wiego.org/wp-content/uploads/2021/02/WIEGO_Statistical_Brief_N26_Pakistan_final.pdf)).

**Example (made up):** Saima is offered Rs 500 for a suit. Materials cost her Rs 200 and it takes 8 hours. Her real pay is **Rs 37.50 per hour**.

## Our solution
An Urdu-first web app that follows one path:

**Check an offer → ask for a fair price → list a product → accept a direct order → track the payment**

## Who benefits
- **Main user:** women in Pakistan who make things at home to sell: clothes, utensils, handicrafts, jewellery or food, or who stitch a customer's own cloth. Our example, Saima, stitches suits in Lahore.
- **Supporting user:** families, students and small boutiques who want handmade things at a clear price.

## How to test it
**Live link:** https://areeba-433.github.io/digital_pakistan_mini_hackathon_web/

**Run it on your own computer:** open `app/index.html` in a browser. There is nothing to install. To test offline mode too, run `python -m http.server 8000` inside `app` and open `http://localhost:8000`.

**Demo logins** (or register your own account under **Log in**):

| Role | Username | Password | What you see |
|---|---|---|---|
| Business owner | `saima` | `Apni@1234` | Orders, products and khata |
| Buyer | `hina` | `Apni@1234` | Her own orders, their status and what is left to pay |

Checking an offer and browsing the shop need no account. Sending an order does.

The app opens in Urdu. Press **English** at the top to switch.

1. **Check offer:** the Rs 500 example is already filled in. Change the numbers, or choose "Middleman" for who pays for materials.
2. Press **Ask for a better price** to see the Urdu reply. The app never sends it for you.
3. **Fair price:** change the hours, rate and profit, then press **List it at this price** and log in or register as a business owner.
4. In the product form, type a very low price to see the warning. Choose **Something else** to type your own item and craft.
5. **Shop:** search for a product, shop or city, in Urdu or English, or filter by craft. Switch between **Products** and **Shops**, and open a shop to see everything it sells. Then open "Phool embroidered suit", choose your city and courier, rider or pickup, and send an order. If you are not logged in, the app asks you to log in first and keeps the form you filled in: use `hina`. A box shows the whole order: press **Confirm order**. Keep the code you get.
6. Log in as `saima`. **My work → Orders:** accept the order, enter the delivery charge and an advance. A message for the buyer opens. Then press **Mark as sent** and add a tracking number, and later **Mark complete**.
7. **My work → Khata:** the order is already there, with the delivery charge kept apart from her pay per hour. Add a payment and see the balance change.
8. **Shop → Track my order:** enter the code to see the maker's answer on an Ordered, Accepted, On its way, Completed timeline, with the delivery charge and tracking number. The order is also in the buyer's **My orders**.

9. **Tailoring:** order "Suit stitching, your cloth" as `hina`. The shop shows only a starting price, because hours depend on the design. As `saima`, press **Give a price**, change the hours for this design and see the price and her real hourly pay change. The buyer sends the cloth only after agreeing. Then press **Cloth received** and write what arrived. Both sides see the same note, so there is no argument later.

**To restore the sample data,** add `#/reset` to the end of the app's address and confirm: https://areeba-433.github.io/digital_pakistan_mini_hackathon_web/#/reset

**Try it with two phones (use the live link):**
1. Maker's phone: **My work → Products → Share**, and send the link to the buyer.
2. Buyer's phone: open the link, fill in the order, join as a buyer or log in, send it, then press **Send to the maker**.
3. Maker's phone: open that link, log in and press **Add to my orders**. Accept it, then press **Tell the buyer**.
4. Buyer's phone: open the reply link to see the new status.

**Good to know:** this is a prototype with no server. Data is saved in each browser, and links carry a product, order or reply to another phone. A shared link shows a drawing instead of the maker's own photo. An order link contains the buyer's contact and city, so it should go only to the maker. Owners register a business WhatsApp number. It is not shown in the shop; WhatsApp opens the shop's chat only after a buyer places an order on the same browser. We leave it out of shared product links, so there the buyer picks the chat the link came from. Sample shops have no number. The shop list shows the sample shops and the owners registered in the same browser. We do not deliver: the maker books a courier or rider herself, or agrees a safe public place, and the buyer sends the full address in their private chat. Accounts are also saved only in that browser. The next step is a shared online database with proper accounts.

**Security, made for shared phones and shared links:**
- Registration needs a strong password: at least 8 characters with a capital letter, a small letter, a number and a symbol. A list ticks off each rule, and very common passwords are refused.
- Five wrong passwords lock that account for one minute, even after a reload.
- After 5 minutes without use, the app logs out by itself. It also logs out when the tab closes.
- Passwords are stored as PBKDF2 hashes with a random salt, never as plain text. The demo password is public.
- Owners and buyers can change their password, and must enter the current one first. Changing the shop's WhatsApp number needs the password too.
- The page runs only its own scripts (Content Security Policy), uses no outside libraries, and will not open inside another site's frame.
- **Fake replies:** each order has a secret key, and the maker's reply is signed with it (HMAC). A forged, changed or old reply link cannot change the order.
- **Fake links:** everything in a link is checked, limited and shown as plain text. Products opened from a link carry a warning to check the price.
- **Photos:** only JPG, PNG and WebP are accepted. They are redrawn, which removes hidden location data.
- **Order codes** are random and hard to guess.
- `app/vercel.json` and `app/_headers` add security headers if the app is hosted on Vercel or Netlify. Our live link is on GitHub Pages, which does not use them, so there the page relies on its own Content Security Policy and frame check.

**Limits:** no app is safe from every attack. Without a server, someone who can open the browser's developer tools can still read or change the saved data, including a shop's WhatsApp number. Please do not reuse a password from another account.

**Built for slow internet:** the whole app is about 700 KB, including photos, has no outside requests and works offline after the first visit. Photos are shrunk before saving.

## Credits
- Plain HTML, CSS and JavaScript, with no libraries.
- Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Noto Nastaliq Urdu](https://github.com/notofonts/nastaliq), both under the SIL Open Font License (copies in `app/fonts`).
- Sample product photos come from Wikimedia Commons. We cropped them and made them smaller; the cropped versions keep the same licences:
  - Embroidered suit: [Josephine Powell, Wereldmuseum](https://commons.wikimedia.org/wiki/File:Collectie_NMvWereldculturen,_TM-3500-9,_Wit_geborduurd_vrouwenhemd._Josephine_Powell_Collection,_voor_1965.jpg), CC BY 4.0
  - Phulkari dupatta: [Chiswick Chap](https://commons.wikimedia.org/wiki/File:A_Phulkari_with_traditional_flower_pattern_on_unworked_background.jpg), CC BY-SA 4.0
  - Cushion cover: [Thilagalakshmi](https://commons.wikimedia.org/wiki/File:CUSHON_COVER-EMBROIDERY.JPG), CC BY-SA 4.0
  - Plain suit: [Pakwaseb](https://commons.wikimedia.org/wiki/File:Saraiki_Kurta.jpg), CC BY-SA 3.0
  - Sindhi dupatta: [Jainamishra, Wovensouls Collection](https://commons.wikimedia.org/wiki/File:Traditional_Sindh_Shawl_courtesy_the_Wovensouls_Collection,_Singapore.jpg), CC BY-SA 4.0
  - Clay cooking pot: [siaosiao](https://commons.wikimedia.org/wiki/File:Chinese_Clay_Pots.jpg), CC BY-SA 2.0
  - Painted pottery jar: [Neek-Theri](https://commons.wikimedia.org/wiki/File:Blue_Pottery_painted_object.jpg), CC BY-SA 4.0
  - Handmade basket: [Mjtommey](https://commons.wikimedia.org/wiki/File:Handmade_basket_kudzu.jpg), CC BY-SA 3.0
  - Glass bangles: [schwiki](https://commons.wikimedia.org/wiki/File:Multicolor_Glass_Bangles_Gangotri_WTK20150915-DSC_4117.jpg), CC BY-SA 4.0
  - Mango pickle: [Miansari66](https://commons.wikimedia.org/wiki/File:Mango_Pickle_Home_Made_Style.JPG), CC0
- The sewing machine photo on "Suit stitching, your cloth" is by [tsuacctnt on Flickr](https://www.flickr.com/photos/8842985@N03/633158834), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). We cropped it and made it smaller.
- The photos are only examples. The photographers and museums have no link to this project, and the pieces shown are not for sale.
- The photo of the embroidered bag was supplied by our team and is used with permission. We cropped it.
- Icons and the drawings for new products were made for this project in code.
- All shops, people and orders are made up. We use no quotes from the Quaid.
- AI use: Claude helped with brainstorming, visual design, code, testing and text. The app has no AI in it.
