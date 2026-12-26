// Flux Shield — built-in ad & tracker domain list.
// Matching is suffix-based: "doubleclick.net" also blocks "ad.doubleclick.net".
module.exports = [
  // Google ads / analytics
  'doubleclick.net', 'googleadservices.com', 'googlesyndication.com', 'google-analytics.com',
  'googletagmanager.com', 'googletagservices.com', 'adservice.google.com', 'pagead2.googlesyndication.com',
  'imasdk.googleapis.com', 'app-measurement.com', 'firebaselogging-pa.googleapis.com',
  // Meta / social trackers
  'connect.facebook.net', 'pixel.facebook.com', 'an.facebook.com', 'ads-twitter.com', 'analytics.twitter.com',
  'static.ads-twitter.com', 'ads.linkedin.com', 'px.ads.linkedin.com', 'snap.licdn.com', 'analytics.tiktok.com',
  'ads.tiktok.com', 'business-api.tiktok.com', 'ct.pinterest.com', 'ads.pinterest.com', 'tr.snapchat.com',
  'sc-static.net', 'ads.reddit.com', 'events.reddit.com', 'alb.reddit.com', 'ads.yahoo.com', 'analytics.yahoo.com',
  // Microsoft / Amazon ads
  'bat.bing.com', 'ads.microsoft.com', 'clarity.ms', 'amazon-adsystem.com', 'aax.amazon-adsystem.com',
  'assoc-amazon.com',
  // Ad networks & exchanges
  'adnxs.com', 'adsrvr.org', 'criteo.com', 'criteo.net', 'taboola.com', 'outbrain.com', 'outbrainimg.com',
  'pubmatic.com', 'rubiconproject.com', 'openx.net', 'casalemedia.com', 'indexww.com', 'smartadserver.com',
  'moatads.com', 'adform.net', 'adroll.com', 'yieldmo.com', 'sharethrough.com', 'triplelift.com', '3lift.com',
  'teads.tv', 'media.net', 'contextweb.com', 'lijit.com', 'sovrn.com', 'gumgum.com', 'bidswitch.net',
  'zemanta.com', 'revcontent.com', 'mgid.com', 'propellerads.com', 'popads.net', 'popcash.net', 'adsterra.com',
  'exoclick.com', 'juicyads.com', 'trafficjunky.net', 'adcash.com', 'admixer.net', 'yieldlab.net', 'spotxchange.com',
  'spotx.tv', 'springserve.com', 'districtm.io', 'emxdgt.com', 'adtechus.com', 'advertising.com', 'serving-sys.com',
  'flashtalking.com', 'innovid.com', 'tremorhub.com', 'undertone.com', 'conversantmedia.com', 'mathtag.com',
  'turn.com', 'rlcdn.com', 'bluekai.com', 'demdex.net', 'everesttech.net', 'omtrdc.net', '2o7.net',
  'krxd.net', 'exelator.com', 'agkn.com', 'tapad.com', 'adsymptotic.com', 'crwdcntrl.net', 'eyeota.net',
  'liadm.com', 'id5-sync.com', 'onetag-sys.com', 'smaato.net', 'inmobi.com', 'unityads.unity3d.com',
  'applovin.com', 'applvn.com', 'vungle.com', 'chartboost.com', 'ironsrc.com', 'startappservice.com',
  'adcolony.com', 'mopub.com', 'adzerk.net', 'carbonads.com', 'buysellads.com', 'servedbyadbutler.com',
  'infolinks.com', 'kargo.com', 'nativo.com', 'connatix.com', 'primis.tech', 'vidazoo.com', 'aniview.com',
  'seedtag.com', 'quantserve.com', 'quantcount.com', 'scorecardresearch.com', 'imrworldwide.com',
  // Analytics / session replay / fingerprinting
  'hotjar.com', 'hotjar.io', 'mouseflow.com', 'fullstory.com', 'crazyegg.com', 'luckyorange.com',
  'inspectlet.com', 'smartlook.com', 'logrocket.io', 'mixpanel.com', 'amplitude.com', 'heap.io', 'heapanalytics.com',
  'segment.io', 'segment.com', 'cdn.segment.com', 'kissmetrics.com', 'chartbeat.com', 'chartbeat.net',
  'newrelic.com', 'nr-data.net', 'parsely.com', 'branch.io', 'app.link', 'adjust.com', 'appsflyer.com',
  'kochava.com', 'singular.net', 'statcounter.com', 'histats.com', 'clicky.com', 'yandex.ru/metrika',
  'mc.yandex.ru', 'top-fwz1.mail.ru', 'counter.yadro.ru', 'hm.baidu.com', 'cnzz.com', 'optimizely.com',
  'quantcast.com', 'comscore.com', 'permutive.com', 'permutive.app', 'tealiumiq.com', 'tiqcdn.com',
  'ensighten.com', 'bounceexchange.com', 'bouncex.net', 'zergnet.com', 'fingerprintjs.com', 'fpjs.io',
  'sentry-cdn.com', 'bugsnag.com', 'trackjs.com', 'pingdom.net', 'mxpnl.com', 'mktoresp.com', 'marketo.net',
  'pardot.com', 'hs-analytics.net', 'hs-banner.com', 'hsadspixel.net', 'hubspot.net/analytics', 'adobedtm.com',
  'cookielaw.org', 'onetrust.com', 'cookiebot.com', 'trustarc.com', 'consensu.org', 'quantcast.mgr.consensu.org',
  // Misc tracking
  'pixel.wp.com', 'stats.wp.com', 'disqusads.com', 'ad.doubleclick.net', 'adlightning.com', 'confiant-integrations.net',
  'cdn.taboola.com', 'trc.taboola.com', 'widgets.outbrain.com', 'zdbb.net', 'ml314.com', 'dotomi.com',
  'emxdigital.com', 'gammaplatform.com', 'intentiq.com', 'lotame.com', 'pippio.com', 'rfihub.com',
  'sitescout.com', 'simpli.fi', 'adgrx.com', 'yieldify.com', 'steelhousemedia.com', 'dpm.demdex.net',
  'bidr.io', 'ads.pubmatic.com', 'cdn.krxd.net', 'go-mpulse.net', 'pxchk.net', 'px-cloud.net',
];
