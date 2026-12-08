// Proves the admin and review rules live in the database, not the website.
// Logs in as a (non-admin) account and tries every admin action straight against Supabase,
// skipping the website entirely. Every line should say "blocked".
//
//   TEST_EMAIL=someone@example.com TEST_PASSWORD='their password' node --env-file=.env.local scripts/check-admin-rules.mjs

import { createClient } from '@supabase/supabase-js';

const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key, TEST_EMAIL: email, TEST_PASSWORD: password } = process.env;
if (!url || !key || !email || !password) {
  console.error('needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, TEST_EMAIL and TEST_PASSWORD');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data: login, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
if (loginError) {
  console.error("couldn't log in:", loginError.message);
  process.exit(1);
}
console.log(`logged in as ${login.user.email}\n`);

let failures = 0;
const report = (what, blocked, detail) => {
  if (!blocked) failures++;
  console.log(`${blocked ? 'blocked ✓' : 'ALLOWED ✗'}  ${what}${detail ? `  (${detail})` : ''}`);
};

const { data: isAdmin } = await supabase.rpc('is_admin');
if (isAdmin !== false) {
  // An admin is allowed to do all of this for real, so stop before changing anything.
  console.error('this is an admin account. run the check with a normal (non-admin) account instead.');
  await supabase.auth.signOut();
  process.exit(1);
}
report('is_admin() says this account is not an admin', true, 'is_admin = false');

const added = await supabase.from('products').insert({ slug: 'rule-test', name: 'rule test', description: 'x', colour: '#000000', image_path: '/packs/vanilla.png', sort_order: 99 });
report('add a flavour', !!added.error, added.error?.message);

const edited = await supabase.from('products').update({ name: 'hacked' }).eq('slug', 'vanilla').select('id');
report('rename a flavour', !edited.error ? edited.data.length === 0 : true, edited.error?.message ?? `${edited.data.length} rows changed`);

const hidden = await supabase.from('products').update({ is_live: false }).eq('slug', 'vanilla').select('id');
report('hide a flavour', !hidden.error ? hidden.data.length === 0 : true, hidden.error?.message ?? `${hidden.data.length} rows changed`);

const removed = await supabase.from('products').delete().eq('slug', 'vanilla').select('id');
report('delete a flavour', !removed.error ? removed.data.length === 0 : true, removed.error?.message ?? `${removed.data.length} rows deleted`);

const products = await supabase.from('products').select('slug, is_live');
const seesHidden = (products.data ?? []).some((p) => !p.is_live);
report('see hidden flavours', !seesHidden, `sees ${products.data?.length ?? 0} flavours, all live: ${!seesHidden}`);

const orders = await supabase.from('orders').select('user_id');
const others = (orders.data ?? []).filter((o) => o.user_id !== login.user.id).length;
report("see other people's orders", others === 0, `sees ${orders.data?.length ?? 0} orders, ${others} belong to someone else`);

const upload = await supabase.storage.from('pack-images').upload(`rule-test-${Date.now()}.png`, new Blob(['x'], { type: 'image/png' }));
report('upload a pack image', !!upload.error, upload.error?.message);

// Reviews: only for flavours you ordered, only your own to edit or delete, emails for admins only.
const { data: live } = await supabase.from('products').select('id, name');
let notOrdered = null;
for (const p of live ?? []) {
  const { data: ordered } = await supabase.rpc('has_ordered', { p_product_id: p.id });
  if (ordered === false) {
    notOrdered = p;
    break;
  }
}
if (notOrdered) {
  const wrote = await supabase.from('reviews').insert({ product_id: notOrdered.id, rating: 5, body: 'rule test' });
  report(`review ${notOrdered.name}, which this account never ordered`, !!wrote.error, wrote.error?.message);
} else {
  console.log('skipped    review a flavour never ordered  (this account has ordered every flavour)');
}

const othersEdited = await supabase.from('reviews').update({ rating: 1 }).neq('user_id', login.user.id).select('id');
report("edit someone else's review", !othersEdited.error ? othersEdited.data.length === 0 : true, othersEdited.error?.message ?? `${othersEdited.data.length} rows changed`);

const othersDeleted = await supabase.from('reviews').delete().neq('user_id', login.user.id).select('id');
report("delete someone else's review", !othersDeleted.error ? othersDeleted.data.length === 0 : true, othersDeleted.error?.message ?? `${othersDeleted.data.length} rows deleted`);

const emails = await supabase.rpc('review_emails');
report("see reviewers' emails", !!emails.error || emails.data.length === 0, emails.error?.message ?? `${emails.data.length} emails returned`);

console.log(failures ? `\n${failures} rule(s) let this account through.` : '\nall admin and review rules held: the database refused every attempt.');
await supabase.auth.signOut();
process.exit(failures ? 1 : 0);
