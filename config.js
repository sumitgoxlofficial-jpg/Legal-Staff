/* Legal Staff — site configuration. Everything here is public and safe to commit; never put a secret in this file.

   googleClientId  OAuth 2.0 "Web application" Client ID from Google Cloud Console (APIs & Services → Credentials).
                   Add every address the site is served from under "Authorised JavaScript origins".
   supabaseUrl     Project URL of the Supabase project, e.g. https://abcd1234.supabase.co
   supabaseKey     The project's publishable (anon) key.

   directoryReviews  false (default). When true, the directory shows client star ratings and reviews and a "Highest rated" sort. Reviews and ratings of
                   advocates may be restricted by Bar Council of India advertising rules: take legal advice before switching this on.

   With supabaseUrl and supabaseKey set, data is stored on the server and shared across devices and team members.
   Without them the site keeps data in the browser only.
   tourVideoBase   Where the Product Tour MP4 files are hosted, e.g. https://<project>.supabase.co/storage/v1/object/public/product-tour (see product-tour/documentation). */
window.LS_CONFIG = {
  googleClientId: '548334921913-me654lnfe1mn7q8rsrn5hsj01u0sj91t.apps.googleusercontent.com',
  supabaseUrl: 'https://ihbbfgzzbpxznbpspyam.supabase.co',
  directoryCategories: false, // Show the browse link only after the category hub passes staging checks.
  directoryReviews: false,
  directoryAnalytics: false, // Enable only after consent and tag review. See seo/INTEGRATIONS.md.
  supabaseKey: 'sb_publishable_JFuccB-z-0I1zRlzuAi0VA_-84zj94g',
  // Product Tour videos: the folder holding the <slug>.mp4 files, either a path on this site or the https address of a storage bucket / CDN. Empty = no videos are shown.
  tourVideoBase: '/static/tour-videos'
};
