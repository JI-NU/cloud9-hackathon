// The fields that are played: one number makes a set of three. Everybody who plays in the same hour gets the same set.
// Picked by simulation: each can be won, ordinary coaches make about as many points on one as on another, in the first round the one who calls
// for help can be saved, and the ball's lane runs along the top,
// through the middle and along the bottom equally often, so that no way is always free (docs/DESIGN.md).
(function (root) {
  'use strict';
  root.FIELDS = [
    61595, 62802, 62459, 62076, 61628, 60942, 60269, 61463, 60566, 62445, 60909, 60289, 61548, 61852,
    62630, 61660, 62663, 61601, 60730, 62313, 62234, 61112, 60473, 61983, 60736, 60961, 62161, 60841,
    62873, 61607, 62298, 62655, 60565, 60781, 61771, 60558, 60227, 62859, 61013, 61935, 63083, 61745,
    61414, 62357, 61606, 62284, 62535, 62120, 61631, 61163, 60669, 60351, 61697, 61710, 62019, 61565,
    60912, 61966, 60226, 61901, 60436, 61716, 61037, 60370, 61155, 62435, 60581, 63034, 62791, 60409,
    62269, 62072, 61906, 62625, 62771, 61088, 60488, 60258, 60778, 60257, 62045, 60659, 63119, 61029,
    62400, 61470, 62981, 63033, 60461, 61596, 61259, 61437, 61286, 60916, 62169, 61635];
  if (typeof module !== 'undefined') module.exports = root.FIELDS;
})(typeof window !== 'undefined' ? window : globalThis);
