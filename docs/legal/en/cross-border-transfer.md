# Gezgin — Explicit Consent Text on the Transfer of Personal Data Abroad (English translation)

> **Informational translation.** The legally binding text is the Turkish original: `docs/legal/yurt-disi-aktarim.md`.
> The in-app English text (`locales/en/translation.json` → `legal.cross_border_transfer.body`) is generated from this file.
> Update this file whenever the Turkish original changes. Placeholders in square brackets are filled in together with the Turkish text.

---

This text has been prepared under Article 9 of Personal Data Protection Law No. 6698 ("KVKK") to inform you about the transfer of your personal data abroad and to obtain your explicit consent for this transfer. How your personal data is processed is explained in full in the KVKK Privacy Notice.

## Why is a transfer abroad needed?

Gezgin's servers are outside Türkiye. For your account, profile, posts, messages and other information you save in the app to be stored, and for the service to work, this data has to be processed by service providers abroad.

## Which data is transferred, to whom and to which country?

**Supabase Inc.** (hosting, database, authentication, file storage)
- **Country:** European Union, Frankfurt (Germany) data centre. The provider is a US-based company.
- **Data:** All your personal data kept on our servers:
  - account and profile information, consent records
  - posts, comments, photos and videos
  - messages
  - routes, trips and location shares
  - visited and saved places
  - notifications, reports and support records
- **Purpose:** Providing the service and storing data securely.

**650 Industries, Inc. (Expo)**
- **Country:** USA.
- **Data:**
  - your device's notification token for phone notifications
  - the notification's title and text (sender name; message preview unless you turned it off in Settings)
  - your device's IP address and app version when downloading an app update
- **Purpose:** Sending phone notifications and delivering app updates.

**Apple Inc. / Google LLC**
- **Country:** USA.
- **Data:** Notification token and notification content.
- **Purpose:** Delivering notifications to your device (Apple and Google notification infrastructure).

**[EMAIL SERVICE — to be chosen]**
- **Country:** [COUNTRY].
- **Data:** Your email address.
- **Purpose:** Account verification and password reset emails.

In addition, while you use the app your device connects directly to some services. These services see your device's IP address and the content of the request:
- **Map images (OpenFreeMap):** The area you are viewing on the map
- **Place and address search (Photon, komoot GmbH, Germany):** Your search text
- **Map software (jsDelivr):** Technical connection information

## What safeguards are in place?

- Your data is encrypted in transit (HTTPS/TLS). It is stored encrypted on disk on the server.
- Every table in the database has access rules. Each user can only access data they are authorised to see.
- Administrator access requires two-step verification.
- [DATA PROCESSING AGREEMENT / STANDARD CONTRACT — to be determined by the lawyer] is concluded with service providers.

## What happens if you do not give or withdraw your consent?

Because all of Gezgin's data is kept on servers abroad, an account cannot be created and the service cannot be provided without this transfer.

You can withdraw your consent at any time in Settings → My consents. Withdrawing your consent means your account and personal data will be deleted. Before deleting, you can get a copy of your data in Settings → Download my data. Withdrawal does not affect transfers made up to that date.

For your other rights under KVKK and how to apply, see the KVKK Privacy Notice.

---
