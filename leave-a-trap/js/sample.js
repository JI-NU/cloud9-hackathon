// A sample day for films and documents: 23 SIMULATED visitors with three nights each, made with the real rules.
// Only used with ?sample=1, kept apart from real scores and labelled on screen.
(function (root) {
  'use strict';
  root.SAMPLE = {
    plays: 23, falls: 48, marks: [], last: { n: 23, w: [true, true, true], t: 15, s: 7, falls: 1, cash: 29000, rank: [11,23] },
    room: [
      { k: 'crusher', x: 650, y: 583, n: 16, kills: 1, seen: 7, h: '0000100', t: 9, e: 1, w: 3, f: 2, m: 22000, s: 3 },
      { k: 'spinner', x: 1050, y: 583, n: 17, kills: 1, seen: 6, h: '001000', t: 15, e: 1, w: 3, f: 0, m: 30000, s: 7 },
      { k: 'laser', x: 800, y: 798, n: 18, kills: 1, seen: 5, h: '00010', t: 16, e: 1, w: 3, f: 0, m: 31000, s: 7 },
      { k: 'saw', x: 600, y: 755, n: 19, kills: 2, seen: 4, h: '0110', t: 14, e: 2, w: 3, f: 1, m: 28000, s: 6 },
      { k: 'cannon', x: 950, y: 626, n: 20, kills: 1, seen: 3, h: '100', t: 13, e: 1, w: 3, f: 6, m: 22000, s: 5 },
      { k: 'cannon', x: 600, y: 454, n: 21, kills: 1, seen: 2, h: '01', t: 9, e: 1, w: 3, f: 6, m: 18000, s: 3 },
      { k: 'laser', x: 500, y: 454, n: 22, kills: 0, seen: 1, h: '0', t: 12, e: 0, w: 3, f: 2, m: 25000, s: 5 },
      { k: 'crusher', x: 450, y: 626, n: 23, kills: 0, seen: 0, h: '', t: 15, e: 0, w: 3, f: 1, m: 29000, s: 7 }
    ],
    gone: [
      { k: 'spinner', n: 1, kills: 2, seen: 8, h: '', t: 15, e: 2, w: 3, f: 2, m: 28000, s: 6 },
      { k: 'cannon', n: 2, kills: 0, seen: 8, h: '', t: 15, e: 0, w: 3, f: 7, m: 23000, s: 6 },
      { k: 'crusher', n: 3, kills: 1, seen: 8, h: '', t: 16, e: 1, w: 3, f: 1, m: 30000, s: 7 },
      { k: 'cannon', n: 4, kills: 1, seen: 8, h: '', t: 16, e: 1, w: 3, f: 3, m: 28000, s: 7 },
      { k: 'crusher', n: 5, kills: 0, seen: 8, h: '', t: 17, e: 0, w: 3, f: 0, m: 32000, s: 8 },
      { k: 'saw', n: 6, kills: 0, seen: 8, h: '', t: 14, e: 0, w: 3, f: 2, m: 27000, s: 6 },
      { k: 'saw', n: 7, kills: 2, seen: 8, h: '', t: 14, e: 2, w: 3, f: 4, m: 25000, s: 5 },
      { k: 'spinner', n: 8, kills: 1, seen: 8, h: '', t: 13, e: 1, w: 3, f: 0, m: 28000, s: 4 },
      { k: 'crusher', n: 9, kills: 0, seen: 8, h: '', t: 12, e: 0, w: 3, f: 0, m: 27000, s: 4 },
      { k: 'crusher', n: 10, kills: 2, seen: 8, h: '', t: 15, e: 2, w: 3, f: 0, m: 30000, s: 7 },
      { k: 'spinner', n: 11, kills: 1, seen: 8, h: '', t: 12, e: 1, w: 3, f: 4, m: 23000, s: 4 },
      { k: 'saw', n: 12, kills: 1, seen: 8, h: '', t: 14, e: 1, w: 3, f: 6, m: 23000, s: 6 },
      { k: 'cannon', n: 13, kills: 1, seen: 8, h: '', t: 16, e: 1, w: 3, f: 1, m: 30000, s: 7 },
      { k: 'cannon', n: 14, kills: 0, seen: 8, h: '', t: 13, e: 0, w: 3, f: 0, m: 28000, s: 5 },
      { k: 'cannon', n: 15, kills: 2, seen: 8, h: '', t: 14, e: 2, w: 3, f: 0, m: 29000, s: 6 }
    ],
    feed: [
      { v: 20, n: 15, k: 'cannon' },
      { v: 21, n: 16, k: 'crusher' },
      { v: 21, n: 19, k: 'saw' },
      { v: 21, n: 15, k: 'cannon' },
      { v: 21, n: 20, k: 'cannon' },
      { v: 22, n: 18, k: 'laser' },
      { v: 22, n: 19, k: 'saw' },
      { v: 23, n: 21, k: 'cannon' }
    ],
    walks: [
      { n: 16, a: '1m8p1w8p268p2g8p2q8p2z8n388i3g8d3p883z8649874i844r80517y5b7y5k815s865x845x7u617s6a7x6j806t8173817d827n827x8387838h838q868z8c978h9g8m9p8o9z8oa98oaj8oat8mb28hb98abe82bl7ybv7zc580cf81cp81cz82d983dj84dt85e385ed86en87ex88f789fh8afr8ag18bgb8cgl8dgv8eh58ehf8fhp8ghz8hi98iij8jit8jj28kjc8ljm8mjw8n' },
      { n: 17, a: '1l8q1u8v23902c942k992t9e329i3b9n3k9r3t9v429z4ba34la84uac53af5caj5man5var64au6eay6nb16wb576b87fbb7pbe7ybh88bg8ibe8sbc91ba9bb79lb59vb3a4b1aeazaoaxayayb7b1bhb4brb6c0b8cabbckb9ctb6d3b3dcb0dmaxdvaue5areeaoeoalexaif7affhacfqa9g0a6g9a3gja0gs9xh29uhb9rhl9ohu9li49iie9fin9cix99j696jg93jp90jz8x' },
      { n: 18, a: '1l8o1u8j208b25832a7u2g7m2o7g2x7c36783f743o703x6w476s4g6o4p6l4y6h586d5h6a5r67606369606j5x6s5u725r7c5o7l5l7v5j845g8e5d8o5d8x5f975i9h5k9q5na05qaa5saj5rat5pb35nbd5lbm5nbw5qc55qcf5ocp5qcy5ud85tdi5sdr5ue15yea62ej66es6af26dfb6hfj6efo6bfv68g469gd6cgm6hgv6mh46rhc6vhl70hu75i37aic7fik7jiu7lj47lje7mjo7njy7qk77tkh7ukr7vl17wl883' },
      { n: 19, a: '1m8p1w8p268p2g8p2p8o2y8j378e3g8a3p863z8649874j874s8651825b7y5l7z5u8163866a8c6f8l6k8t6p926u9b6z9j759s7aa07ha77qab7zaf89ai8ial8saj92ah9cag9jak9tana1aia6afaca8ag9zap9uat9wb29zbc9ybm9xbw9wc69ucf9tcp9scz9qd99pdj9odt9me39led9ken9iex9hf79gfg9efq9dg09cga9agk99gu98h496he95ho94hy92i891ih90ir8yj18xjb8wjl8ujv8tk58s' },
      { n: 20, a: '1m8p1w8p268p2g8p2q8p308p3a8p3k8p3u8p448p4e8p4o8p4y8p588p5i8p5s8p628p6c8p6m8p6w8p768p7g8p7q8p808p8a8p8k8p8u8p948p9e8p9o8p9y8pa88pai8pas8pb18mba8nbj8rbs8rc18mca8hci8dcp88cv83d481de81do82dy83e884ei85es86f286fc87fm88fw89g68agg8bgq8ch08dha8ehk8fhu8gi38gid8hin8iix8jj78kjh8ljr8mk18n' },
      { n: 21, a: '1m8p1w8p268p2g8p2q8p308p3a8p3k8p3u8p448p4e8p4o8p4y8p588p5i8p5s8p628p6c8p6m8p6w8p768p7g8p7q8p808p8a8p8k8p8u8p948p9e8p9o8p9y8pa88pai8pas8pb18mba8nbj8rbs8rc18mca8hci8dcp88cv83d481de81do82dy83e884ei85es86f286fc87fm88fw89g68agg8bgq8ch08dha8ehk8fhu8gi38gid8hin8iix8jj78kjh8ljr8mk18n' },
      { n: 22, a: '1l8o1u8j238e2c8a2k852u8334833e843o843x87468c4e8h4n8m4w8o568o5g8o5q8o608o6a8o6k8o6u8o748r7d8v7j8t7o8l7w8g868h8d8c8i848q8090809a819k829u82a483ac7zah7qan7iat7aaz79b77fbg7jbq7kc07jc97fcj7ccs78d175db72dl6zdu6xe26sea6leg6len6sev6xf570fc74ff7afl7hfu7lg47nge7pgn7rgx7uh77whg7yhq80i083ia85ij87it89j38cjd8ejm8gjw8i' },
      { n: 23, a: '1m8p1w8p268p2e8u2n8z2w9335983a9g3f9p3p9o3z9o499n4j9n4t9m539l5d9l5n9k5w9p659t6ba16ga96mai6saq70ak78ae7ga87oa27ya188a08ia48ra890ab99af9jad9tac9xa3a09ta99oah9iag98ah91am8tat8pb28mbb8hbk8dbt88c284cc84cm85cv81d47xdd7tdn7pdt7hdz79e672ec6uej6ner6geu67ey5yf85xfi5xfs5xg25wgc5xgm5xgu63h269ha6ehj6khr6phz6vi871ig76io7ciw7hj57njd7tjl7yju84k289' }
    ],
    clips: [
      { id: 48, v: 23, own: false, times: 0, min: 975, why: 'quick', w: 43, num: 1, s: 79, path: '1j8p1r8p218p2a8l2i8h2r8c30873a863k873t83427z4b7u4k7q4t7m527h5c7h5m7i5s7c5y7467726h73', t: 299, r: 1, traps: [{k: 'cannon', x: 600, y: 454, n: 21},{k: 'laser', x: 500, y: 454, n: 22},{k: 'crusher', x: 450, y: 626, n: 23},{k: 'crusher', x: 650, y: 583, n: 16},{k: 'saw', x: 600, y: 755, n: 19}] },
      { id: 47, v: 22, own: false, times: 0, min: 958, why: 'dodge', w: 83, num: 2, s: 131, path: '1j8p1r8p218p2b8p2l8p2t8u328z3b933k983t9c429h4c9g4m9g4w9g569f5g9f5q9e609e699d699d699d699d699d6a9n6a9x6ga56mae6wac76ab77al78av7ab57bbf7lbd', t: 624, r: 1, traps: [{k: 'saw', x: 600, y: 755, n: 19},{k: 'cannon', x: 800, y: 669, n: 15},{k: 'cannon', x: 950, y: 626, n: 20},{k: 'crusher', x: 650, y: 583, n: 16},{k: 'laser', x: 500, y: 454, n: 22}] },
      { id: 43, v: 21, own: false, times: 1, min: 941, why: 'dodge', w: 86, num: 3, s: 135, path: '1j8p1r8p208l288h2i8g2s8g328g3c8g3m8g3w8g468g4g8h4m8n4r8w508y5a8y5g945l9d5r9l5w9u649s6c9m6h9e6m956t96729b78957d8w7e8u7e8u768u6w8u6u926u9c6u9m', t: 902, r: 1, traps: [{k: 'cannon', x: 800, y: 669, n: 15},{k: 'spinner', x: 500, y: 540, n: 21},{k: 'cannon', x: 700, y: 712, n: 13},{k: 'cannon', x: 950, y: 626, n: 20},{k: 'saw', x: 600, y: 755, n: 19}] },
      { id: 39, v: 20, own: false, times: 2, min: 924, why: 'again', w: 56, num: 3, s: 32, path: '1j8p1t8p238p2d8o2l8j2v8f358g3f8g3p8g', t: 1312, r: 0.6, traps: [{k: 'cannon', x: 800, y: 669, n: 15},{k: 'saw', x: 550, y: 626, n: 12},{k: 'saw', x: 600, y: 755, n: 19},{k: 'crusher', x: 650, y: 583, n: 16},{k: 'cannon', x: 700, y: 712, n: 13}] },
      { id: 38, v: 20, own: true, times: 0, min: 923, why: 'own', w: 106, num: 0, s: 106, path: '1j8p1o8p1y8o268j2g8f2q8g308g3a8g3k8g3u8g448g4e8g4o8h4y8h588h5i8h5r8i608n688t6d926i9a6n9j6r9s6sa26tac6uam6xat77ar', t: 1209, r: 0.6, traps: [{k: 'cannon', x: 950, y: 798, n: 20},{k: 'cannon', x: 800, y: 669, n: 15},{k: 'cannon', x: 950, y: 626, n: 20},{k: 'saw', x: 600, y: 755, n: 19},{k: 'saw', x: 550, y: 626, n: 12}] },
      { id: 33, v: 19, own: false, times: 0, min: 906, why: 'quick', w: 43, num: 1, s: 64, path: '1j8p1t8p238p2c8u2l8z2v8y358y3d933m983n9i3n9s3w9w45a04ea44na84xa757a6', t: 202, r: 1, traps: [{k: 'cannon', x: 700, y: 712, n: 13},{k: 'cannon', x: 800, y: 669, n: 15},{k: 'crusher', x: 650, y: 583, n: 16},{k: 'cannon', x: 1150, y: 497, n: 14}] },
      { id: 32, v: 16, own: false, times: 1, min: 857, why: 'again', w: 56, num: 2, s: 53, path: '1j8p1m8p1w8p258q2e8v2n8x2v8s348o3d8j3m8e3v8943854c804k7z4p88', t: 355, r: 1, traps: [{k: 'crusher', x: 400, y: 669, n: 10},{k: 'saw', x: 550, y: 626, n: 12},{k: 'crusher', x: 650, y: 583, n: 16},{k: 'cannon', x: 700, y: 712, n: 13},{k: 'cannon', x: 800, y: 669, n: 15}] },
      { id: 31, v: 16, own: false, times: 0, min: 857, why: 'quick', w: 43, num: 1, s: 70, path: '1j8p1o8p1y8p288p2i8p2r8n308i398d3i883r84407z497x4j7y4t7y537z5d7z5n805w826588', t: 352, r: 1, traps: [{k: 'crusher', x: 400, y: 669, n: 10},{k: 'saw', x: 550, y: 626, n: 12},{k: 'cannon', x: 700, y: 712, n: 13},{k: 'spinner', x: 750, y: 497, n: 16},{k: 'cannon', x: 800, y: 669, n: 15}] },
      { id: 30, v: 13, own: false, times: 0, min: 809, why: 'plain', w: 20, num: 0, s: 125, path: '1j8p1m8p1w8p268p2g8p2p8o2y8j378e3g8a3o853x804480448a438h438h448f4a864d804d804d804d804g7z4p7u4y7r587s5h7q5m7i5s7d617i687l6e7c6l766u77', t: 233, r: 1, traps: [{k: 'saw', x: 550, y: 626, n: 12},{k: 'saw', x: 400, y: 540, n: 7},{k: 'crusher', x: 400, y: 669, n: 10},{k: 'cannon', x: 700, y: 712, n: 13}] },
      { id: 13, v: 4, own: true, times: 0, min: 668, why: 'own', w: 106, num: 0, s: 121, path: '1j8p1m8p1w8p268p2g8p2q8p2z8q388v3h903q943y99479e4g9i4p9m4x9n529e56965b8x5g8p5p8k5y8g688h6h8j6m8s6s8x708s798q7i8u7q907v99819e8999', t: 1150, r: 1, traps: [{k: 'cannon', x: 650, y: 626, n: 4},{k: 'laser', x: 450, y: 669, n: -1},{k: 'cannon', x: 1100, y: 583, n: -4},{k: 'crusher', x: 550, y: 626, n: 3},{k: 'cannon', x: 750, y: 497, n: 2}] },
      { id: 8, v: 2, own: false, times: 2, min: 634, why: 'dodge', w: 89, num: 2, s: 98, path: '1j8p1o8p1y8p288p2i8p2s8p328p3b8n3k8i3u8f448g4d8d4m894t824y7u547l597d5f755k6w5p6x5t765v7g5u7q5t7v5t7v5y7t', t: 738, r: 1, traps: [{k: 'laser', x: 450, y: 669, n: -1},{k: 'cannon', x: 750, y: 497, n: 2},{k: 'cannon', x: 1100, y: 583, n: -4},{k: 'crusher', x: 650, y: 712, n: -7}] }
    ]
  };
  if (typeof module !== 'undefined') module.exports = root.SAMPLE;
})(typeof window !== 'undefined' ? window : globalThis);
