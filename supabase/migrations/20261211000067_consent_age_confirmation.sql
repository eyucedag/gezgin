-- KVKK (B1): sign-up records an explicit "I am 18 or older" statement instead of asking for a birth date.
alter type public.consent_type add value if not exists 'age_confirmation';
-- Data requests (B5): notify the requester when answered, notify admins when a request arrives.
alter type public.notification_type add value if not exists 'account_data_request_answered';
alter type public.notification_type add value if not exists 'admin_new_data_request';
