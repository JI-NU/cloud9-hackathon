// Ghost core: records a player's crosshair per slot, encodes it compactly and plays it back.
//
// Encoded format, version 1 (one string):
//
//   HTAG|1|<name length>:<name>|<seed>|<total>|<slot>;<slot>;...;~<checksum>
//
//   slot      points,rt,held,appear,ax,ay,shots,path      (held is 0 or 1)
//   shots     <tick><code> repeated; code h = head, b = body, f = friendly, w = wild
//   path      for every sample, dx then dy, each as the difference from the previous sample
//             (the first from 0). A difference is zigzag mapped (0,-1,1,-2 -> 0,1,2,3) and
//             written low bits first in base64url characters: 5 value bits each, plus
//             32 when another character follows.
//   checksum  FNV-1a 32-bit of everything before '~', 8 lowercase hex digits. It rejects
//             truncated and damaged strings that would otherwise still parse.
//
// The name is length-prefixed, so it may contain any character. A new format gets a new number
// after HTAG.
(function (root) {
  'use strict';

  var HTA = root.HTA = root.HTA || {};

  var VERSION = 1;
  var MAX_NAME = 24;
  var MAX_SLOTS = 64;
  var MAX_SAMPLES = 2000;
  var MAX_SHOTS = 256;
  var MAX_COORD = 1600;
  var MAX_TICK = 99999;
  var MAX_POINTS = 1000000;
  var MAX_TEXT = 1000000;

  var ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var CODES = { head: 'h', body: 'b', friendly: 'f', wild: 'w' };
  var OUTCOMES = { h: 'head', b: 'body', f: 'friendly', w: 'wild' };

  function isOutcome(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CODES, value);
  }

  // Rounds and clamps recorder input; NaN and non-numbers become the fallback.
  function toInt(value, min, max, fallback) {
    if (typeof value !== 'number' || value !== value) return fallback;
    // "+ 0" turns -0 into 0, which would not survive a round trip.
    return Math.min(max, Math.max(min, Math.round(value))) + 0;
  }

  function toCoord(value) {
    return toInt(value, -MAX_COORD, MAX_COORD, 0);
  }

  function isInt(value, min, max) {
    return Number.isInteger(value) && value >= min && value <= max;
  }

  function isValidSlot(slot) {
    if (!slot || !isInt(slot.points, -MAX_POINTS, MAX_POINTS)) return false;
    if (!isInt(slot.rt, -1, MAX_TICK) || typeof slot.held !== 'boolean') return false;
    if (!isInt(slot.appear, 0, MAX_TICK)) return false;
    if (!isInt(slot.ax, -MAX_COORD, MAX_COORD) || !isInt(slot.ay, -MAX_COORD, MAX_COORD)) return false;
    if (slot.shots.length > MAX_SHOTS) return false;
    for (var i = 0; i < slot.shots.length; i++) {
      if (!isInt(slot.shots[i][0], 0, MAX_TICK) || !isOutcome(slot.shots[i][1])) return false;
    }
    if (slot.path.length % 2 !== 0 || slot.path.length > 2 * MAX_SAMPLES) return false;
    for (var j = 0; j < slot.path.length; j++) {
      if (!isInt(slot.path[j], -MAX_COORD, MAX_COORD)) return false;
    }
    return true;
  }

  function isValidGhost(ghost) {
    if (ghost.name.length > MAX_NAME || !Number.isSafeInteger(ghost.seed)) return false;
    if (ghost.slots.length > MAX_SLOTS) return false;
    var sum = 0;
    for (var i = 0; i < ghost.slots.length; i++) {
      if (!isValidSlot(ghost.slots[i])) return false;
      sum += ghost.slots[i].points;
    }
    return ghost.total === sum;
  }

  function createRecorder(options) {
    var opts = options || {};
    var name = String(opts.name || '').slice(0, MAX_NAME);
    var seed = toInt(opts.seed, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, 0);
    var slots = [];
    var current = null;

    return {
      // An index other than the next one is not recorded, so stored positions stay slot indices.
      beginSlot: function (index) {
        current = index === slots.length && index < MAX_SLOTS ? { ticks: 0, shots: [], path: [], last: null, pin: null } : null;
      },

      sample: function (dx, dy) {
        if (!current) return;
        current.last = [toCoord(dx), toCoord(dy)];
        if (current.ticks % 2 === 0 && current.path.length < 2 * MAX_SAMPLES) {
          var point = current.pin || current.last;
          current.path.push(point[0], point[1]);
          current.pin = null;
        }
        current.ticks++;
      },

      shot: function (tick, outcome) {
        if (!current || !isOutcome(outcome) || current.shots.length >= MAX_SHOTS) return;
        var at = toInt(tick, 0, MAX_TICK, 0);
        current.shots.push([at, outcome]);
        // A hit between two stored samples would be replayed as their average, which may miss:
        // store the position of the hit in both.
        if (outcome !== 'wild' && at % 2 === 1 && at === current.ticks - 1 && at < current.path.length) {
          current.path[at - 1] = current.last[0];
          current.path[at] = current.last[1];
          current.pin = current.last;
        }
      },

      endSlot: function (result) {
        if (!current) return;
        var r = result || {};
        slots.push({
          points: toInt(r.points, -MAX_POINTS, MAX_POINTS, 0),
          rt: toInt(r.rt, -1, MAX_TICK, -1),
          held: !!r.held,
          appear: toInt(r.appear, 0, MAX_TICK, 0),
          ax: toCoord(r.ax),
          ay: toCoord(r.ay),
          shots: current.shots,
          path: current.path
        });
        current = null;
      },

      finish: function () {
        var total = 0;
        var copy = slots.map(function (s) {
          total += s.points;
          return {
            points: s.points, rt: s.rt, held: s.held, appear: s.appear, ax: s.ax, ay: s.ay,
            shots: s.shots.map(function (shot) { return [shot[0], shot[1]]; }),
            path: s.path.slice()
          };
        });
        return { v: VERSION, name: name, seed: seed, total: total, slots: copy };
      }
    };
  }

  function checksum(text) {
    var hash = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
    }
    return ('0000000' + (hash >>> 0).toString(16)).slice(-8);
  }

  function encodeNumber(value) {
    var rest = value < 0 ? -2 * value - 1 : 2 * value;
    var out = '';
    while (rest >= 32) {
      out += ALPHABET.charAt(32 + (rest % 32));
      rest = Math.floor(rest / 32);
    }
    return out + ALPHABET.charAt(rest);
  }

  function encodePath(path) {
    var out = '';
    for (var i = 0; i < path.length; i++) {
      out += encodeNumber(path[i] - (i >= 2 ? path[i - 2] : 0));
    }
    return out;
  }

  // Returns null for a bad character, an unfinished or oversized number, or too many samples.
  function decodePath(text) {
    var path = [];
    var value = 0;
    var scale = 1;
    for (var i = 0; i < text.length; i++) {
      var digit = ALPHABET.indexOf(text.charAt(i));
      if (digit < 0) return null;
      value += (digit % 32) * scale;
      if (digit >= 32) {
        scale *= 32;
        // Three characters hold the largest possible difference.
        if (scale > 32 * 32) return null;
        continue;
      }
      if (path.length >= 2 * MAX_SAMPLES) return null;
      var delta = value % 2 ? -(value + 1) / 2 : value / 2;
      path.push(delta + (path.length >= 2 ? path[path.length - 2] : 0));
      value = 0;
      scale = 1;
    }
    return scale === 1 ? path : null;
  }

  // Expects a valid ghost.
  function encode(ghost) {
    var body = 'HTAG|' + VERSION + '|' + ghost.name.length + ':' + ghost.name +
      '|' + ghost.seed + '|' + ghost.total + '|';
    ghost.slots.forEach(function (s) {
      var shots = s.shots.map(function (shot) { return shot[0] + CODES[shot[1]]; }).join('');
      body += [s.points, s.rt, s.held ? 1 : 0, s.appear, s.ax, s.ay, shots, encodePath(s.path)].join(',') + ';';
    });
    return body + '~' + checksum(body);
  }

  function parseInteger(text) {
    return /^-?\d{1,16}$/.test(text) ? Number(text) : NaN;
  }

  function parseShots(text) {
    if (!/^(?:\d{1,5}[hbfw])*$/.test(text)) return null;
    return (text.match(/\d+[hbfw]/g) || []).map(function (shot) {
      return [Number(shot.slice(0, -1)), OUTCOMES[shot.slice(-1)]];
    });
  }

  function parseSlot(text) {
    var f = text.split(',');
    if (f.length !== 8 || (f[2] !== '0' && f[2] !== '1')) return null;
    var shots = parseShots(f[6]);
    var path = decodePath(f[7]);
    if (!shots || !path) return null;
    return {
      points: parseInteger(f[0]), rt: parseInteger(f[1]), held: f[2] === '1', appear: parseInteger(f[3]),
      ax: parseInteger(f[4]), ay: parseInteger(f[5]), shots: shots, path: path
    };
  }

  function decode(text) {
    if (typeof text !== 'string' || text.length > MAX_TEXT) return null;
    var end = text.length - 9;
    if (end < 0 || text.charAt(end) !== '~') return null;
    var body = text.slice(0, end);
    if (text.slice(end + 1) !== checksum(body)) return null;

    var head = /^HTAG\|1\|(\d{1,2}):/.exec(body);
    if (!head) return null;
    var nameEnd = head[0].length + Number(head[1]);
    var name = body.slice(head[0].length, nameEnd);
    if (name.length !== Number(head[1])) return null;
    var numbers = /^\|(-?\d{1,16})\|(-?\d{1,16})\|/.exec(body.slice(nameEnd));
    if (!numbers) return null;

    // Every slot ends with ';', so the last piece of the split must be empty.
    var parts = body.slice(nameEnd + numbers[0].length).split(';');
    if (parts.pop() !== '' || parts.length > MAX_SLOTS) return null;
    var slots = [];
    for (var i = 0; i < parts.length; i++) {
      var slot = parseSlot(parts[i]);
      if (!slot) return null;
      slots.push(slot);
    }

    var ghost = { v: VERSION, name: name, seed: Number(numbers[1]), total: Number(numbers[2]), slots: slots };
    return isValidGhost(ghost) ? ghost : null;
  }

  function createPlayer(ghost) {
    var slots = ghost.slots;

    function slotAt(index) {
      return Number.isInteger(index) && slots[index] || null;
    }

    return {
      slotCount: function () {
        return slots.length;
      },

      info: function (index) {
        var s = slotAt(index);
        return s && { points: s.points, rt: s.rt, held: s.held, appear: s.appear, ax: s.ax, ay: s.ay };
      },

      at: function (index, tick) {
        var s = slotAt(index);
        if (!s || !s.path.length) return { dx: 0, dy: 0 };
        var path = s.path;
        var last = path.length / 2 - 1;
        var pos = tick > 0 ? Math.min(tick / 2, last) : 0;
        var k = Math.floor(pos);
        var next = Math.min(k + 1, last);
        var t = pos - k;
        return {
          dx: path[2 * k] + (path[2 * next] - path[2 * k]) * t,
          dy: path[2 * k + 1] + (path[2 * next + 1] - path[2 * k + 1]) * t
        };
      },

      shots: function (index, fromTick, toTick) {
        var s = slotAt(index);
        if (!s) return [];
        return s.shots
          .filter(function (shot) { return shot[0] >= fromTick && shot[0] < toTick; })
          .map(function (shot) { return [shot[0], shot[1]]; });
      }
    };
  }

  HTA.Ghost = {
    createRecorder: createRecorder,
    encode: encode,
    decode: decode,
    createPlayer: createPlayer
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = HTA.Ghost;
})(typeof globalThis !== 'undefined' ? globalThis : this);
