# Facebook organic publishing
This is an opt-in local publisher for the Winnipeg Web Works Page only. It uses Meta's official Page feed API, not a password or personal profile. See https://developers.facebook.com/docs/graph-api/reference/page/feed/ . A Page token with pages_manage_posts and applicable Page/app permissions is required. Set a supported Graph API version in FACEBOOK_GRAPH_VERSION; never paste credentials into chat or commit them.
 
Copy facebook-queue.example.json to a private directory; review each post and set approved=true only for accurate, authorized copy. AI-generated Facebook drafts from agent.mjs can be reviewed and converted to the same queue shape. No automatic approval. Once the approved queue runs out the publisher stops. No paid ads, messages, comments, groups or additional pages are touched.
 
Run with Node 20+:
 
    node marketing/facebook.mjs /private/queue.json /private/webworks-state
 
This is a dry run unless FACEBOOK_PUBLISH=yes. For live use set FACEBOOK_PAGE_ID, FACEBOOK_PAGE_TOKEN and FACEBOOK_GRAPH_VERSION in a protected environment outside this public repository. The publisher verifies that the token identifies the specified Page and expected business name. For scheduling, install a daily cron entry under your Linux user (use absolute paths, source a chmod 600 environment file in a private directory and keep logs private):
 
    0 10 * * * . /private/webworks.env && /usr/bin/node /path/to/repo/marketing/facebook.mjs /private/queue.json /private/webworks-state
 
Cron time follows the host timezone; the daily cap follows America/Winnipeg. Keep the state directory on persistent private disk. Pending ledger entries block all new publications until reconciled against the real Page. Do not delete an uncertain entry without checking whether it was posted. If a process crashes, verify it is not running before removing its lock directory. Browser login does not automatically grant API credentials. No live token or scheduled job has been configured by this commit.
