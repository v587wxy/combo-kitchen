/*! qrcode-generator 2.0.4
Copyright (c) 2009 Kazuhiko Arase
https://github.com/kazuhikoarase/qrcode-generator
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE. */
//---------------------------------------------------------------------
//
// QR Code Generator for JavaScript
//
// Copyright (c) 2009 Kazuhiko Arase
//
// URL: http://www.d-project.com/
//
// Licensed under the MIT license:
//  http://www.opensource.org/licenses/mit-license.php
//
// The word 'QR Code' is registered trademark of
// DENSO WAVE INCORPORATED
//  http://www.denso-wave.com/qrcode/faqpatent-e.html
//
//---------------------------------------------------------------------

var qrcode = function() {

  //---------------------------------------------------------------------
  // qrcode
  //---------------------------------------------------------------------

  /**
   * qrcode
   * @param typeNumber 1 to 40
   * @param errorCorrectionLevel 'L','M','Q','H'
   */
  var qrcode = function(typeNumber, errorCorrectionLevel) {

    var PAD0 = 0xEC;
    var PAD1 = 0x11;

    var _typeNumber = typeNumber;
    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
    var _modules = null;
    var _moduleCount = 0;
    var _dataCache = null;
    var _dataList = [];

    var _this = {};

    var makeImpl = function(test, maskPattern) {

      _moduleCount = _typeNumber * 4 + 17;
      _modules = function(moduleCount) {
        var modules = new Array(moduleCount);
        for (var row = 0; row < moduleCount; row += 1) {
          modules[row] = new Array(moduleCount);
          for (var col = 0; col < moduleCount; col += 1) {
            modules[row][col] = null;
          }
        }
        return modules;
      }(_moduleCount);

      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(_moduleCount - 7, 0);
      setupPositionProbePattern(0, _moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);

      if (_typeNumber >= 7) {
        setupTypeNumber(test);
      }

      if (_dataCache == null) {
        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
      }

      mapData(_dataCache, maskPattern);
    };

    var setupPositionProbePattern = function(row, col) {

      for (var r = -1; r <= 7; r += 1) {

        if (row + r <= -1 || _moduleCount <= row + r) continue;

        for (var c = -1; c <= 7; c += 1) {

          if (col + c <= -1 || _moduleCount <= col + c) continue;

          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
            _modules[row + r][col + c] = true;
          } else {
            _modules[row + r][col + c] = false;
          }
        }
      }
    };

    var getBestMaskPattern = function() {

      var minLostPoint = 0;
      var pattern = 0;

      for (var i = 0; i < 8; i += 1) {

        makeImpl(true, i);

        var lostPoint = QRUtil.getLostPoint(_this);

        if (i == 0 || minLostPoint > lostPoint) {
          minLostPoint = lostPoint;
          pattern = i;
        }
      }

      return pattern;
    };

    var setupTimingPattern = function() {

      for (var r = 8; r < _moduleCount - 8; r += 1) {
        if (_modules[r][6] != null) {
          continue;
        }
        _modules[r][6] = (r % 2 == 0);
      }

      for (var c = 8; c < _moduleCount - 8; c += 1) {
        if (_modules[6][c] != null) {
          continue;
        }
        _modules[6][c] = (c % 2 == 0);
      }
    };

    var setupPositionAdjustPattern = function() {

      var pos = QRUtil.getPatternPosition(_typeNumber);

      for (var i = 0; i < pos.length; i += 1) {

        for (var j = 0; j < pos.length; j += 1) {

          var row = pos[i];
          var col = pos[j];

          if (_modules[row][col] != null) {
            continue;
          }

          for (var r = -2; r <= 2; r += 1) {

            for (var c = -2; c <= 2; c += 1) {

              if (r == -2 || r == 2 || c == -2 || c == 2
                  || (r == 0 && c == 0) ) {
                _modules[row + r][col + c] = true;
              } else {
                _modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    };

    var setupTypeNumber = function(test) {

      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
      }

      for (var i = 0; i < 18; i += 1) {
        var mod = (!test && ( (bits >> i) & 1) == 1);
        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
      }
    };

    var setupTypeInfo = function(test, maskPattern) {

      var data = (_errorCorrectionLevel << 3) | maskPattern;
      var bits = QRUtil.getBCHTypeInfo(data);

      // vertical
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 6) {
          _modules[i][8] = mod;
        } else if (i < 8) {
          _modules[i + 1][8] = mod;
        } else {
          _modules[_moduleCount - 15 + i][8] = mod;
        }
      }

      // horizontal
      for (var i = 0; i < 15; i += 1) {

        var mod = (!test && ( (bits >> i) & 1) == 1);

        if (i < 8) {
          _modules[8][_moduleCount - i - 1] = mod;
        } else if (i < 9) {
          _modules[8][15 - i - 1 + 1] = mod;
        } else {
          _modules[8][15 - i - 1] = mod;
        }
      }

      // fixed module
      _modules[_moduleCount - 8][8] = (!test);
    };

    var mapData = function(data, maskPattern) {

      var inc = -1;
      var row = _moduleCount - 1;
      var bitIndex = 7;
      var byteIndex = 0;
      var maskFunc = QRUtil.getMaskFunction(maskPattern);

      for (var col = _moduleCount - 1; col > 0; col -= 2) {

        if (col == 6) col -= 1;

        while (true) {

          for (var c = 0; c < 2; c += 1) {

            if (_modules[row][col - c] == null) {

              var dark = false;

              if (byteIndex < data.length) {
                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
              }

              var mask = maskFunc(row, col - c);

              if (mask) {
                dark = !dark;
              }

              _modules[row][col - c] = dark;
              bitIndex -= 1;

              if (bitIndex == -1) {
                byteIndex += 1;
                bitIndex = 7;
              }
            }
          }

          row += inc;

          if (row < 0 || _moduleCount <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    };

    var createBytes = function(buffer, rsBlocks) {

      var offset = 0;

      var maxDcCount = 0;
      var maxEcCount = 0;

      var dcdata = new Array(rsBlocks.length);
      var ecdata = new Array(rsBlocks.length);

      for (var r = 0; r < rsBlocks.length; r += 1) {

        var dcCount = rsBlocks[r].dataCount;
        var ecCount = rsBlocks[r].totalCount - dcCount;

        maxDcCount = Math.max(maxDcCount, dcCount);
        maxEcCount = Math.max(maxEcCount, ecCount);

        dcdata[r] = new Array(dcCount);

        for (var i = 0; i < dcdata[r].length; i += 1) {
          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
        }
        offset += dcCount;

        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

        var modPoly = rawPoly.mod(rsPoly);
        ecdata[r] = new Array(rsPoly.getLength() - 1);
        for (var i = 0; i < ecdata[r].length; i += 1) {
          var modIndex = i + modPoly.getLength() - ecdata[r].length;
          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
        }
      }

      var totalCodeCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalCodeCount += rsBlocks[i].totalCount;
      }

      var data = new Array(totalCodeCount);
      var index = 0;

      for (var i = 0; i < maxDcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < dcdata[r].length) {
            data[index] = dcdata[r][i];
            index += 1;
          }
        }
      }

      for (var i = 0; i < maxEcCount; i += 1) {
        for (var r = 0; r < rsBlocks.length; r += 1) {
          if (i < ecdata[r].length) {
            data[index] = ecdata[r][i];
            index += 1;
          }
        }
      }

      return data;
    };

    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

      var buffer = qrBitBuffer();

      for (var i = 0; i < dataList.length; i += 1) {
        var data = dataList[i];
        buffer.put(data.getMode(), 4);
        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
        data.write(buffer);
      }

      // calc num max data.
      var totalDataCount = 0;
      for (var i = 0; i < rsBlocks.length; i += 1) {
        totalDataCount += rsBlocks[i].dataCount;
      }

      if (buffer.getLengthInBits() > totalDataCount * 8) {
        throw 'code length overflow. ('
          + buffer.getLengthInBits()
          + '>'
          + totalDataCount * 8
          + ')';
      }

      // end code
      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
        buffer.put(0, 4);
      }

      // padding
      while (buffer.getLengthInBits() % 8 != 0) {
        buffer.putBit(false);
      }

      // padding
      while (true) {

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD0, 8);

        if (buffer.getLengthInBits() >= totalDataCount * 8) {
          break;
        }
        buffer.put(PAD1, 8);
      }

      return createBytes(buffer, rsBlocks);
    };

    _this.addData = function(data, mode) {

      mode = mode || 'Byte';

      var newData = null;

      switch(mode) {
      case 'Numeric' :
        newData = qrNumber(data);
        break;
      case 'Alphanumeric' :
        newData = qrAlphaNum(data);
        break;
      case 'Byte' :
        newData = qr8BitByte(data);
        break;
      case 'Kanji' :
        newData = qrKanji(data);
        break;
      default :
        throw 'mode:' + mode;
      }

      _dataList.push(newData);
      _dataCache = null;
    };

    _this.isDark = function(row, col) {
      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
        throw row + ',' + col;
      }
      return _modules[row][col];
    };

    _this.getModuleCount = function() {
      return _moduleCount;
    };

    _this.make = function() {
      if (_typeNumber < 1) {
        var typeNumber = 1;

        for (; typeNumber < 40; typeNumber++) {
          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
          var buffer = qrBitBuffer();

          for (var i = 0; i < _dataList.length; i++) {
            var data = _dataList[i];
            buffer.put(data.getMode(), 4);
            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
            data.write(buffer);
          }

          var totalDataCount = 0;
          for (var i = 0; i < rsBlocks.length; i++) {
            totalDataCount += rsBlocks[i].dataCount;
          }

          if (buffer.getLengthInBits() <= totalDataCount * 8) {
            break;
          }
        }

        _typeNumber = typeNumber;
      }

      makeImpl(false, getBestMaskPattern() );
    };

    _this.createTableTag = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var qrHtml = '';

      qrHtml += '<table style="';
      qrHtml += ' border-width: 0px; border-style: none;';
      qrHtml += ' border-collapse: collapse;';
      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
      qrHtml += '">';
      qrHtml += '<tbody>';

      for (var r = 0; r < _this.getModuleCount(); r += 1) {

        qrHtml += '<tr>';

        for (var c = 0; c < _this.getModuleCount(); c += 1) {
          qrHtml += '<td style="';
          qrHtml += ' border-width: 0px; border-style: none;';
          qrHtml += ' border-collapse: collapse;';
          qrHtml += ' padding: 0px; margin: 0px;';
          qrHtml += ' width: ' + cellSize + 'px;';
          qrHtml += ' height: ' + cellSize + 'px;';
          qrHtml += ' background-color: ';
          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
          qrHtml += ';';
          qrHtml += '"/>';
        }

        qrHtml += '</tr>';
      }

      qrHtml += '</tbody>';
      qrHtml += '</table>';

      return qrHtml;
    };

    _this.createSvgTag = function(cellSize, margin, alt, title) {

      var opts = {};
      if (typeof arguments[0] == 'object') {
        // Called by options.
        opts = arguments[0];
        // overwrite cellSize and margin.
        cellSize = opts.cellSize;
        margin = opts.margin;
        alt = opts.alt;
        title = opts.title;
      }

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      // Compose alt property surrogate
      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
      alt.text = alt.text || null;
      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

      // Compose title property surrogate
      title = (typeof title === 'string') ? {text: title} : title || {};
      title.text = title.text || null;
      title.id = (title.text) ? title.id || 'qrcode-title' : null;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var c, mc, r, mr, qrSvg='', rect;

      rect = 'l' + cellSize + ',0 0,' + cellSize +
        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
      qrSvg += '>';
      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
          escapeXml(title.text) + '</title>' : '';
      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
          escapeXml(alt.text) + '</description>' : '';
      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
      qrSvg += '<path d="';

      for (r = 0; r < _this.getModuleCount(); r += 1) {
        mr = r * cellSize + margin;
        for (c = 0; c < _this.getModuleCount(); c += 1) {
          if (_this.isDark(r, c) ) {
            mc = c*cellSize+margin;
            qrSvg += 'M' + mc + ',' + mr + rect;
          }
        }
      }

      qrSvg += '" stroke="transparent" fill="black"/>';
      qrSvg += '</svg>';

      return qrSvg;
    };

    _this.createDataURL = function(cellSize, margin) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      return createDataURL(size, size, function(x, y) {
        if (min <= x && x < max && min <= y && y < max) {
          var c = Math.floor( (x - min) / cellSize);
          var r = Math.floor( (y - min) / cellSize);
          return _this.isDark(r, c)? 0 : 1;
        } else {
          return 1;
        }
      } );
    };

    _this.createImgTag = function(cellSize, margin, alt) {

      cellSize = cellSize || 2;
      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;

      var img = '';
      img += '<img';
      img += '\u0020src="';
      img += _this.createDataURL(cellSize, margin);
      img += '"';
      img += '\u0020width="';
      img += size;
      img += '"';
      img += '\u0020height="';
      img += size;
      img += '"';
      if (alt) {
        img += '\u0020alt="';
        img += escapeXml(alt);
        img += '"';
      }
      img += '/>';

      return img;
    };

    var escapeXml = function(s) {
      var escaped = '';
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charAt(i);
        switch(c) {
        case '<': escaped += '&lt;'; break;
        case '>': escaped += '&gt;'; break;
        case '&': escaped += '&amp;'; break;
        case '"': escaped += '&quot;'; break;
        default : escaped += c; break;
        }
      }
      return escaped;
    };

    var _createHalfASCII = function(margin) {
      var cellSize = 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r1, r2, p;

      var blocks = {
        '██': '█',
        '█ ': '▀',
        ' █': '▄',
        '  ': ' '
      };

      var blocksLastLineNoMargin = {
        '██': '▀',
        '█ ': '▀',
        ' █': ' ',
        '  ': ' '
      };

      var ascii = '';
      for (y = 0; y < size; y += 2) {
        r1 = Math.floor((y - min) / cellSize);
        r2 = Math.floor((y + 1 - min) / cellSize);
        for (x = 0; x < size; x += 1) {
          p = '█';

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
            p = ' ';
          }

          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
            p += ' ';
          }
          else {
            p += '█';
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
        }

        ascii += '\n';
      }

      if (size % 2 && margin > 0) {
        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.createASCII = function(cellSize, margin) {
      cellSize = cellSize || 1;

      if (cellSize < 2) {
        return _createHalfASCII(margin);
      }

      cellSize -= 1;
      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

      var size = _this.getModuleCount() * cellSize + margin * 2;
      var min = margin;
      var max = size - margin;

      var y, x, r, p;

      var white = Array(cellSize+1).join('██');
      var black = Array(cellSize+1).join('  ');

      var ascii = '';
      var line = '';
      for (y = 0; y < size; y += 1) {
        r = Math.floor( (y - min) / cellSize);
        line = '';
        for (x = 0; x < size; x += 1) {
          p = 1;

          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
            p = 0;
          }

          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
          line += p ? white : black;
        }

        for (r = 0; r < cellSize; r += 1) {
          ascii += line + '\n';
        }
      }

      return ascii.substring(0, ascii.length-1);
    };

    _this.renderTo2dContext = function(context, cellSize) {
      cellSize = cellSize || 2;
      var length = _this.getModuleCount();
      for (var row = 0; row < length; row++) {
        for (var col = 0; col < length; col++) {
          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
          context.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
      }
    }

    return _this;
  };

  //---------------------------------------------------------------------
  // qrcode.stringToBytes
  //---------------------------------------------------------------------

  qrcode.stringToBytesFuncs = {
    'default' : function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        bytes.push(c & 0xff);
      }
      return bytes;
    }
  };

  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

  //---------------------------------------------------------------------
  // qrcode.createStringToBytes
  //---------------------------------------------------------------------

  /**
   * @param unicodeData base64 string of byte array.
   * [16bit Unicode],[16bit Bytes], ...
   * @param numChars
   */
  qrcode.createStringToBytes = function(unicodeData, numChars) {

    // create conversion map.

    var unicodeMap = function() {

      var bin = base64DecodeInputStream(unicodeData);
      var read = function() {
        var b = bin.read();
        if (b == -1) throw 'eof';
        return b;
      };

      var count = 0;
      var unicodeMap = {};
      while (true) {
        var b0 = bin.read();
        if (b0 == -1) break;
        var b1 = read();
        var b2 = read();
        var b3 = read();
        var k = String.fromCharCode( (b0 << 8) | b1);
        var v = (b2 << 8) | b3;
        unicodeMap[k] = v;
        count += 1;
      }
      if (count != numChars) {
        throw count + ' != ' + numChars;
      }

      return unicodeMap;
    }();

    var unknownChar = '?'.charCodeAt(0);

    return function(s) {
      var bytes = [];
      for (var i = 0; i < s.length; i += 1) {
        var c = s.charCodeAt(i);
        if (c < 128) {
          bytes.push(c);
        } else {
          var b = unicodeMap[s.charAt(i)];
          if (typeof b == 'number') {
            if ( (b & 0xff) == b) {
              // 1byte
              bytes.push(b);
            } else {
              // 2bytes
              bytes.push(b >>> 8);
              bytes.push(b & 0xff);
            }
          } else {
            bytes.push(unknownChar);
          }
        }
      }
      return bytes;
    };
  };

  //---------------------------------------------------------------------
  // QRMode
  //---------------------------------------------------------------------

  var QRMode = {
    MODE_NUMBER :    1 << 0,
    MODE_ALPHA_NUM : 1 << 1,
    MODE_8BIT_BYTE : 1 << 2,
    MODE_KANJI :     1 << 3
  };

  //---------------------------------------------------------------------
  // QRErrorCorrectionLevel
  //---------------------------------------------------------------------

  var QRErrorCorrectionLevel = {
    L : 1,
    M : 0,
    Q : 3,
    H : 2
  };

  //---------------------------------------------------------------------
  // QRMaskPattern
  //---------------------------------------------------------------------

  var QRMaskPattern = {
    PATTERN000 : 0,
    PATTERN001 : 1,
    PATTERN010 : 2,
    PATTERN011 : 3,
    PATTERN100 : 4,
    PATTERN101 : 5,
    PATTERN110 : 6,
    PATTERN111 : 7
  };

  //---------------------------------------------------------------------
  // QRUtil
  //---------------------------------------------------------------------

  var QRUtil = function() {

    var PATTERN_POSITION_TABLE = [
      [],
      [6, 18],
      [6, 22],
      [6, 26],
      [6, 30],
      [6, 34],
      [6, 22, 38],
      [6, 24, 42],
      [6, 26, 46],
      [6, 28, 50],
      [6, 30, 54],
      [6, 32, 58],
      [6, 34, 62],
      [6, 26, 46, 66],
      [6, 26, 48, 70],
      [6, 26, 50, 74],
      [6, 30, 54, 78],
      [6, 30, 56, 82],
      [6, 30, 58, 86],
      [6, 34, 62, 90],
      [6, 28, 50, 72, 94],
      [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102],
      [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110],
      [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118],
      [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126],
      [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134],
      [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142],
      [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150],
      [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158],
      [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166],
      [6, 30, 58, 86, 114, 142, 170]
    ];
    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

    var _this = {};

    var getBCHDigit = function(data) {
      var digit = 0;
      while (data != 0) {
        digit += 1;
        data >>>= 1;
      }
      return digit;
    };

    _this.getBCHTypeInfo = function(data) {
      var d = data << 10;
      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
      }
      return ( (data << 10) | d) ^ G15_MASK;
    };

    _this.getBCHTypeNumber = function(data) {
      var d = data << 12;
      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
      }
      return (data << 12) | d;
    };

    _this.getPatternPosition = function(typeNumber) {
      return PATTERN_POSITION_TABLE[typeNumber - 1];
    };

    _this.getMaskFunction = function(maskPattern) {

      switch (maskPattern) {

      case QRMaskPattern.PATTERN000 :
        return function(i, j) { return (i + j) % 2 == 0; };
      case QRMaskPattern.PATTERN001 :
        return function(i, j) { return i % 2 == 0; };
      case QRMaskPattern.PATTERN010 :
        return function(i, j) { return j % 3 == 0; };
      case QRMaskPattern.PATTERN011 :
        return function(i, j) { return (i + j) % 3 == 0; };
      case QRMaskPattern.PATTERN100 :
        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
      case QRMaskPattern.PATTERN101 :
        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
      case QRMaskPattern.PATTERN110 :
        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
      case QRMaskPattern.PATTERN111 :
        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

      default :
        throw 'bad maskPattern:' + maskPattern;
      }
    };

    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
      var a = qrPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i += 1) {
        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
      }
      return a;
    };

    _this.getLengthInBits = function(mode, type) {

      if (1 <= type && type < 10) {

        // 1 - 9

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 10;
        case QRMode.MODE_ALPHA_NUM : return 9;
        case QRMode.MODE_8BIT_BYTE : return 8;
        case QRMode.MODE_KANJI     : return 8;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 27) {

        // 10 - 26

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 12;
        case QRMode.MODE_ALPHA_NUM : return 11;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 10;
        default :
          throw 'mode:' + mode;
        }

      } else if (type < 41) {

        // 27 - 40

        switch(mode) {
        case QRMode.MODE_NUMBER    : return 14;
        case QRMode.MODE_ALPHA_NUM : return 13;
        case QRMode.MODE_8BIT_BYTE : return 16;
        case QRMode.MODE_KANJI     : return 12;
        default :
          throw 'mode:' + mode;
        }

      } else {
        throw 'type:' + type;
      }
    };

    _this.getLostPoint = function(qrcode) {

      var moduleCount = qrcode.getModuleCount();

      var lostPoint = 0;

      // LEVEL1

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount; col += 1) {

          var sameCount = 0;
          var dark = qrcode.isDark(row, col);

          for (var r = -1; r <= 1; r += 1) {

            if (row + r < 0 || moduleCount <= row + r) {
              continue;
            }

            for (var c = -1; c <= 1; c += 1) {

              if (col + c < 0 || moduleCount <= col + c) {
                continue;
              }

              if (r == 0 && c == 0) {
                continue;
              }

              if (dark == qrcode.isDark(row + r, col + c) ) {
                sameCount += 1;
              }
            }
          }

          if (sameCount > 5) {
            lostPoint += (3 + sameCount - 5);
          }
        }
      };

      // LEVEL2

      for (var row = 0; row < moduleCount - 1; row += 1) {
        for (var col = 0; col < moduleCount - 1; col += 1) {
          var count = 0;
          if (qrcode.isDark(row, col) ) count += 1;
          if (qrcode.isDark(row + 1, col) ) count += 1;
          if (qrcode.isDark(row, col + 1) ) count += 1;
          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
          if (count == 0 || count == 4) {
            lostPoint += 3;
          }
        }
      }

      // LEVEL3

      for (var row = 0; row < moduleCount; row += 1) {
        for (var col = 0; col < moduleCount - 6; col += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row, col + 1)
              &&  qrcode.isDark(row, col + 2)
              &&  qrcode.isDark(row, col + 3)
              &&  qrcode.isDark(row, col + 4)
              && !qrcode.isDark(row, col + 5)
              &&  qrcode.isDark(row, col + 6) ) {
            lostPoint += 40;
          }
        }
      }

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount - 6; row += 1) {
          if (qrcode.isDark(row, col)
              && !qrcode.isDark(row + 1, col)
              &&  qrcode.isDark(row + 2, col)
              &&  qrcode.isDark(row + 3, col)
              &&  qrcode.isDark(row + 4, col)
              && !qrcode.isDark(row + 5, col)
              &&  qrcode.isDark(row + 6, col) ) {
            lostPoint += 40;
          }
        }
      }

      // LEVEL4

      var darkCount = 0;

      for (var col = 0; col < moduleCount; col += 1) {
        for (var row = 0; row < moduleCount; row += 1) {
          if (qrcode.isDark(row, col) ) {
            darkCount += 1;
          }
        }
      }

      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;

      return lostPoint;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // QRMath
  //---------------------------------------------------------------------

  var QRMath = function() {

    var EXP_TABLE = new Array(256);
    var LOG_TABLE = new Array(256);

    // initialize tables
    for (var i = 0; i < 8; i += 1) {
      EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i += 1) {
      EXP_TABLE[i] = EXP_TABLE[i - 4]
        ^ EXP_TABLE[i - 5]
        ^ EXP_TABLE[i - 6]
        ^ EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i += 1) {
      LOG_TABLE[EXP_TABLE[i] ] = i;
    }

    var _this = {};

    _this.glog = function(n) {

      if (n < 1) {
        throw 'glog(' + n + ')';
      }

      return LOG_TABLE[n];
    };

    _this.gexp = function(n) {

      while (n < 0) {
        n += 255;
      }

      while (n >= 256) {
        n -= 255;
      }

      return EXP_TABLE[n];
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrPolynomial
  //---------------------------------------------------------------------

  function qrPolynomial(num, shift) {

    if (typeof num.length == 'undefined') {
      throw num.length + '/' + shift;
    }

    var _num = function() {
      var offset = 0;
      while (offset < num.length && num[offset] == 0) {
        offset += 1;
      }
      var _num = new Array(num.length - offset + shift);
      for (var i = 0; i < num.length - offset; i += 1) {
        _num[i] = num[i + offset];
      }
      return _num;
    }();

    var _this = {};

    _this.getAt = function(index) {
      return _num[index];
    };

    _this.getLength = function() {
      return _num.length;
    };

    _this.multiply = function(e) {

      var num = new Array(_this.getLength() + e.getLength() - 1);

      for (var i = 0; i < _this.getLength(); i += 1) {
        for (var j = 0; j < e.getLength(); j += 1) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
        }
      }

      return qrPolynomial(num, 0);
    };

    _this.mod = function(e) {

      if (_this.getLength() - e.getLength() < 0) {
        return _this;
      }

      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

      var num = new Array(_this.getLength() );
      for (var i = 0; i < _this.getLength(); i += 1) {
        num[i] = _this.getAt(i);
      }

      for (var i = 0; i < e.getLength(); i += 1) {
        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
      }

      // recursive call
      return qrPolynomial(num, 0).mod(e);
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // QRRSBlock
  //---------------------------------------------------------------------

  var QRRSBlock = function() {

    var RS_BLOCK_TABLE = [

      // L
      // M
      // Q
      // H

      // 1
      [1, 26, 19],
      [1, 26, 16],
      [1, 26, 13],
      [1, 26, 9],

      // 2
      [1, 44, 34],
      [1, 44, 28],
      [1, 44, 22],
      [1, 44, 16],

      // 3
      [1, 70, 55],
      [1, 70, 44],
      [2, 35, 17],
      [2, 35, 13],

      // 4
      [1, 100, 80],
      [2, 50, 32],
      [2, 50, 24],
      [4, 25, 9],

      // 5
      [1, 134, 108],
      [2, 67, 43],
      [2, 33, 15, 2, 34, 16],
      [2, 33, 11, 2, 34, 12],

      // 6
      [2, 86, 68],
      [4, 43, 27],
      [4, 43, 19],
      [4, 43, 15],

      // 7
      [2, 98, 78],
      [4, 49, 31],
      [2, 32, 14, 4, 33, 15],
      [4, 39, 13, 1, 40, 14],

      // 8
      [2, 121, 97],
      [2, 60, 38, 2, 61, 39],
      [4, 40, 18, 2, 41, 19],
      [4, 40, 14, 2, 41, 15],

      // 9
      [2, 146, 116],
      [3, 58, 36, 2, 59, 37],
      [4, 36, 16, 4, 37, 17],
      [4, 36, 12, 4, 37, 13],

      // 10
      [2, 86, 68, 2, 87, 69],
      [4, 69, 43, 1, 70, 44],
      [6, 43, 19, 2, 44, 20],
      [6, 43, 15, 2, 44, 16],

      // 11
      [4, 101, 81],
      [1, 80, 50, 4, 81, 51],
      [4, 50, 22, 4, 51, 23],
      [3, 36, 12, 8, 37, 13],

      // 12
      [2, 116, 92, 2, 117, 93],
      [6, 58, 36, 2, 59, 37],
      [4, 46, 20, 6, 47, 21],
      [7, 42, 14, 4, 43, 15],

      // 13
      [4, 133, 107],
      [8, 59, 37, 1, 60, 38],
      [8, 44, 20, 4, 45, 21],
      [12, 33, 11, 4, 34, 12],

      // 14
      [3, 145, 115, 1, 146, 116],
      [4, 64, 40, 5, 65, 41],
      [11, 36, 16, 5, 37, 17],
      [11, 36, 12, 5, 37, 13],

      // 15
      [5, 109, 87, 1, 110, 88],
      [5, 65, 41, 5, 66, 42],
      [5, 54, 24, 7, 55, 25],
      [11, 36, 12, 7, 37, 13],

      // 16
      [5, 122, 98, 1, 123, 99],
      [7, 73, 45, 3, 74, 46],
      [15, 43, 19, 2, 44, 20],
      [3, 45, 15, 13, 46, 16],

      // 17
      [1, 135, 107, 5, 136, 108],
      [10, 74, 46, 1, 75, 47],
      [1, 50, 22, 15, 51, 23],
      [2, 42, 14, 17, 43, 15],

      // 18
      [5, 150, 120, 1, 151, 121],
      [9, 69, 43, 4, 70, 44],
      [17, 50, 22, 1, 51, 23],
      [2, 42, 14, 19, 43, 15],

      // 19
      [3, 141, 113, 4, 142, 114],
      [3, 70, 44, 11, 71, 45],
      [17, 47, 21, 4, 48, 22],
      [9, 39, 13, 16, 40, 14],

      // 20
      [3, 135, 107, 5, 136, 108],
      [3, 67, 41, 13, 68, 42],
      [15, 54, 24, 5, 55, 25],
      [15, 43, 15, 10, 44, 16],

      // 21
      [4, 144, 116, 4, 145, 117],
      [17, 68, 42],
      [17, 50, 22, 6, 51, 23],
      [19, 46, 16, 6, 47, 17],

      // 22
      [2, 139, 111, 7, 140, 112],
      [17, 74, 46],
      [7, 54, 24, 16, 55, 25],
      [34, 37, 13],

      // 23
      [4, 151, 121, 5, 152, 122],
      [4, 75, 47, 14, 76, 48],
      [11, 54, 24, 14, 55, 25],
      [16, 45, 15, 14, 46, 16],

      // 24
      [6, 147, 117, 4, 148, 118],
      [6, 73, 45, 14, 74, 46],
      [11, 54, 24, 16, 55, 25],
      [30, 46, 16, 2, 47, 17],

      // 25
      [8, 132, 106, 4, 133, 107],
      [8, 75, 47, 13, 76, 48],
      [7, 54, 24, 22, 55, 25],
      [22, 45, 15, 13, 46, 16],

      // 26
      [10, 142, 114, 2, 143, 115],
      [19, 74, 46, 4, 75, 47],
      [28, 50, 22, 6, 51, 23],
      [33, 46, 16, 4, 47, 17],

      // 27
      [8, 152, 122, 4, 153, 123],
      [22, 73, 45, 3, 74, 46],
      [8, 53, 23, 26, 54, 24],
      [12, 45, 15, 28, 46, 16],

      // 28
      [3, 147, 117, 10, 148, 118],
      [3, 73, 45, 23, 74, 46],
      [4, 54, 24, 31, 55, 25],
      [11, 45, 15, 31, 46, 16],

      // 29
      [7, 146, 116, 7, 147, 117],
      [21, 73, 45, 7, 74, 46],
      [1, 53, 23, 37, 54, 24],
      [19, 45, 15, 26, 46, 16],

      // 30
      [5, 145, 115, 10, 146, 116],
      [19, 75, 47, 10, 76, 48],
      [15, 54, 24, 25, 55, 25],
      [23, 45, 15, 25, 46, 16],

      // 31
      [13, 145, 115, 3, 146, 116],
      [2, 74, 46, 29, 75, 47],
      [42, 54, 24, 1, 55, 25],
      [23, 45, 15, 28, 46, 16],

      // 32
      [17, 145, 115],
      [10, 74, 46, 23, 75, 47],
      [10, 54, 24, 35, 55, 25],
      [19, 45, 15, 35, 46, 16],

      // 33
      [17, 145, 115, 1, 146, 116],
      [14, 74, 46, 21, 75, 47],
      [29, 54, 24, 19, 55, 25],
      [11, 45, 15, 46, 46, 16],

      // 34
      [13, 145, 115, 6, 146, 116],
      [14, 74, 46, 23, 75, 47],
      [44, 54, 24, 7, 55, 25],
      [59, 46, 16, 1, 47, 17],

      // 35
      [12, 151, 121, 7, 152, 122],
      [12, 75, 47, 26, 76, 48],
      [39, 54, 24, 14, 55, 25],
      [22, 45, 15, 41, 46, 16],

      // 36
      [6, 151, 121, 14, 152, 122],
      [6, 75, 47, 34, 76, 48],
      [46, 54, 24, 10, 55, 25],
      [2, 45, 15, 64, 46, 16],

      // 37
      [17, 152, 122, 4, 153, 123],
      [29, 74, 46, 14, 75, 47],
      [49, 54, 24, 10, 55, 25],
      [24, 45, 15, 46, 46, 16],

      // 38
      [4, 152, 122, 18, 153, 123],
      [13, 74, 46, 32, 75, 47],
      [48, 54, 24, 14, 55, 25],
      [42, 45, 15, 32, 46, 16],

      // 39
      [20, 147, 117, 4, 148, 118],
      [40, 75, 47, 7, 76, 48],
      [43, 54, 24, 22, 55, 25],
      [10, 45, 15, 67, 46, 16],

      // 40
      [19, 148, 118, 6, 149, 119],
      [18, 75, 47, 31, 76, 48],
      [34, 54, 24, 34, 55, 25],
      [20, 45, 15, 61, 46, 16]
    ];

    var qrRSBlock = function(totalCount, dataCount) {
      var _this = {};
      _this.totalCount = totalCount;
      _this.dataCount = dataCount;
      return _this;
    };

    var _this = {};

    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

      switch(errorCorrectionLevel) {
      case QRErrorCorrectionLevel.L :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
      case QRErrorCorrectionLevel.M :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
      case QRErrorCorrectionLevel.Q :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
      case QRErrorCorrectionLevel.H :
        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
      default :
        return undefined;
      }
    };

    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

      if (typeof rsBlock == 'undefined') {
        throw 'bad rs block @ typeNumber:' + typeNumber +
            '/errorCorrectionLevel:' + errorCorrectionLevel;
      }

      var length = rsBlock.length / 3;

      var list = [];

      for (var i = 0; i < length; i += 1) {

        var count = rsBlock[i * 3 + 0];
        var totalCount = rsBlock[i * 3 + 1];
        var dataCount = rsBlock[i * 3 + 2];

        for (var j = 0; j < count; j += 1) {
          list.push(qrRSBlock(totalCount, dataCount) );
        }
      }

      return list;
    };

    return _this;
  }();

  //---------------------------------------------------------------------
  // qrBitBuffer
  //---------------------------------------------------------------------

  var qrBitBuffer = function() {

    var _buffer = [];
    var _length = 0;

    var _this = {};

    _this.getBuffer = function() {
      return _buffer;
    };

    _this.getAt = function(index) {
      var bufIndex = Math.floor(index / 8);
      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    };

    _this.put = function(num, length) {
      for (var i = 0; i < length; i += 1) {
        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
      }
    };

    _this.getLengthInBits = function() {
      return _length;
    };

    _this.putBit = function(bit) {

      var bufIndex = Math.floor(_length / 8);
      if (_buffer.length <= bufIndex) {
        _buffer.push(0);
      }

      if (bit) {
        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
      }

      _length += 1;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrNumber
  //---------------------------------------------------------------------

  var qrNumber = function(data) {

    var _mode = QRMode.MODE_NUMBER;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var data = _data;

      var i = 0;

      while (i + 2 < data.length) {
        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
        i += 3;
      }

      if (i < data.length) {
        if (data.length - i == 1) {
          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
        } else if (data.length - i == 2) {
          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
        }
      }
    };

    var strToNum = function(s) {
      var num = 0;
      for (var i = 0; i < s.length; i += 1) {
        num = num * 10 + chatToNum(s.charAt(i) );
      }
      return num;
    };

    var chatToNum = function(c) {
      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      }
      throw 'illegal char :' + c;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrAlphaNum
  //---------------------------------------------------------------------

  var qrAlphaNum = function(data) {

    var _mode = QRMode.MODE_ALPHA_NUM;
    var _data = data;

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _data.length;
    };

    _this.write = function(buffer) {

      var s = _data;

      var i = 0;

      while (i + 1 < s.length) {
        buffer.put(
          getCode(s.charAt(i) ) * 45 +
          getCode(s.charAt(i + 1) ), 11);
        i += 2;
      }

      if (i < s.length) {
        buffer.put(getCode(s.charAt(i) ), 6);
      }
    };

    var getCode = function(c) {

      if ('0' <= c && c <= '9') {
        return c.charCodeAt(0) - '0'.charCodeAt(0);
      } else if ('A' <= c && c <= 'Z') {
        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
      } else {
        switch (c) {
        case ' ' : return 36;
        case '$' : return 37;
        case '%' : return 38;
        case '*' : return 39;
        case '+' : return 40;
        case '-' : return 41;
        case '.' : return 42;
        case '/' : return 43;
        case ':' : return 44;
        default :
          throw 'illegal char :' + c;
        }
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qr8BitByte
  //---------------------------------------------------------------------

  var qr8BitByte = function(data) {

    var _mode = QRMode.MODE_8BIT_BYTE;
    var _data = data;
    var _bytes = qrcode.stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return _bytes.length;
    };

    _this.write = function(buffer) {
      for (var i = 0; i < _bytes.length; i += 1) {
        buffer.put(_bytes[i], 8);
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // qrKanji
  //---------------------------------------------------------------------

  var qrKanji = function(data) {

    var _mode = QRMode.MODE_KANJI;
    var _data = data;

    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
    if (!stringToBytes) {
      throw 'sjis not supported.';
    }
    !function(c, code) {
      // self test for sjis support.
      var test = stringToBytes(c);
      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
        throw 'sjis not supported.';
      }
    }('\u53cb', 0x9746);

    var _bytes = stringToBytes(data);

    var _this = {};

    _this.getMode = function() {
      return _mode;
    };

    _this.getLength = function(buffer) {
      return ~~(_bytes.length / 2);
    };

    _this.write = function(buffer) {

      var data = _bytes;

      var i = 0;

      while (i + 1 < data.length) {

        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

        if (0x8140 <= c && c <= 0x9FFC) {
          c -= 0x8140;
        } else if (0xE040 <= c && c <= 0xEBBF) {
          c -= 0xC140;
        } else {
          throw 'illegal char at ' + (i + 1) + '/' + c;
        }

        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

        buffer.put(c, 13);

        i += 2;
      }

      if (i < data.length) {
        throw 'illegal char at ' + (i + 1);
      }
    };

    return _this;
  };

  //=====================================================================
  // GIF Support etc.
  //

  //---------------------------------------------------------------------
  // byteArrayOutputStream
  //---------------------------------------------------------------------

  var byteArrayOutputStream = function() {

    var _bytes = [];

    var _this = {};

    _this.writeByte = function(b) {
      _bytes.push(b & 0xff);
    };

    _this.writeShort = function(i) {
      _this.writeByte(i);
      _this.writeByte(i >>> 8);
    };

    _this.writeBytes = function(b, off, len) {
      off = off || 0;
      len = len || b.length;
      for (var i = 0; i < len; i += 1) {
        _this.writeByte(b[i + off]);
      }
    };

    _this.writeString = function(s) {
      for (var i = 0; i < s.length; i += 1) {
        _this.writeByte(s.charCodeAt(i) );
      }
    };

    _this.toByteArray = function() {
      return _bytes;
    };

    _this.toString = function() {
      var s = '';
      s += '[';
      for (var i = 0; i < _bytes.length; i += 1) {
        if (i > 0) {
          s += ',';
        }
        s += _bytes[i];
      }
      s += ']';
      return s;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64EncodeOutputStream
  //---------------------------------------------------------------------

  var base64EncodeOutputStream = function() {

    var _buffer = 0;
    var _buflen = 0;
    var _length = 0;
    var _base64 = '';

    var _this = {};

    var writeEncoded = function(b) {
      _base64 += String.fromCharCode(encode(b & 0x3f) );
    };

    var encode = function(n) {
      if (n < 0) {
        // error.
      } else if (n < 26) {
        return 0x41 + n;
      } else if (n < 52) {
        return 0x61 + (n - 26);
      } else if (n < 62) {
        return 0x30 + (n - 52);
      } else if (n == 62) {
        return 0x2b;
      } else if (n == 63) {
        return 0x2f;
      }
      throw 'n:' + n;
    };

    _this.writeByte = function(n) {

      _buffer = (_buffer << 8) | (n & 0xff);
      _buflen += 8;
      _length += 1;

      while (_buflen >= 6) {
        writeEncoded(_buffer >>> (_buflen - 6) );
        _buflen -= 6;
      }
    };

    _this.flush = function() {

      if (_buflen > 0) {
        writeEncoded(_buffer << (6 - _buflen) );
        _buffer = 0;
        _buflen = 0;
      }

      if (_length % 3 != 0) {
        // padding
        var padlen = 3 - _length % 3;
        for (var i = 0; i < padlen; i += 1) {
          _base64 += '=';
        }
      }
    };

    _this.toString = function() {
      return _base64;
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // base64DecodeInputStream
  //---------------------------------------------------------------------

  var base64DecodeInputStream = function(str) {

    var _str = str;
    var _pos = 0;
    var _buffer = 0;
    var _buflen = 0;

    var _this = {};

    _this.read = function() {

      while (_buflen < 8) {

        if (_pos >= _str.length) {
          if (_buflen == 0) {
            return -1;
          }
          throw 'unexpected end of file./' + _buflen;
        }

        var c = _str.charAt(_pos);
        _pos += 1;

        if (c == '=') {
          _buflen = 0;
          return -1;
        } else if (c.match(/^\s$/) ) {
          // ignore if whitespace.
          continue;
        }

        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
        _buflen += 6;
      }

      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
      _buflen -= 8;
      return n;
    };

    var decode = function(c) {
      if (0x41 <= c && c <= 0x5a) {
        return c - 0x41;
      } else if (0x61 <= c && c <= 0x7a) {
        return c - 0x61 + 26;
      } else if (0x30 <= c && c <= 0x39) {
        return c - 0x30 + 52;
      } else if (c == 0x2b) {
        return 62;
      } else if (c == 0x2f) {
        return 63;
      } else {
        throw 'c:' + c;
      }
    };

    return _this;
  };

  //---------------------------------------------------------------------
  // gifImage (B/W)
  //---------------------------------------------------------------------

  var gifImage = function(width, height) {

    var _width = width;
    var _height = height;
    var _data = new Array(width * height);

    var _this = {};

    _this.setPixel = function(x, y, pixel) {
      _data[y * _width + x] = pixel;
    };

    _this.write = function(out) {

      //---------------------------------
      // GIF Signature

      out.writeString('GIF87a');

      //---------------------------------
      // Screen Descriptor

      out.writeShort(_width);
      out.writeShort(_height);

      out.writeByte(0x80); // 2bit
      out.writeByte(0);
      out.writeByte(0);

      //---------------------------------
      // Global Color Map

      // black
      out.writeByte(0x00);
      out.writeByte(0x00);
      out.writeByte(0x00);

      // white
      out.writeByte(0xff);
      out.writeByte(0xff);
      out.writeByte(0xff);

      //---------------------------------
      // Image Descriptor

      out.writeString(',');
      out.writeShort(0);
      out.writeShort(0);
      out.writeShort(_width);
      out.writeShort(_height);
      out.writeByte(0);

      //---------------------------------
      // Local Color Map

      //---------------------------------
      // Raster Data

      var lzwMinCodeSize = 2;
      var raster = getLZWRaster(lzwMinCodeSize);

      out.writeByte(lzwMinCodeSize);

      var offset = 0;

      while (raster.length - offset > 255) {
        out.writeByte(255);
        out.writeBytes(raster, offset, 255);
        offset += 255;
      }

      out.writeByte(raster.length - offset);
      out.writeBytes(raster, offset, raster.length - offset);
      out.writeByte(0x00);

      //---------------------------------
      // GIF Terminator
      out.writeString(';');
    };

    var bitOutputStream = function(out) {

      var _out = out;
      var _bitLength = 0;
      var _bitBuffer = 0;

      var _this = {};

      _this.write = function(data, length) {

        if ( (data >>> length) != 0) {
          throw 'length over';
        }

        while (_bitLength + length >= 8) {
          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
          length -= (8 - _bitLength);
          data >>>= (8 - _bitLength);
          _bitBuffer = 0;
          _bitLength = 0;
        }

        _bitBuffer = (data << _bitLength) | _bitBuffer;
        _bitLength = _bitLength + length;
      };

      _this.flush = function() {
        if (_bitLength > 0) {
          _out.writeByte(_bitBuffer);
        }
      };

      return _this;
    };

    var getLZWRaster = function(lzwMinCodeSize) {

      var clearCode = 1 << lzwMinCodeSize;
      var endCode = (1 << lzwMinCodeSize) + 1;
      var bitLength = lzwMinCodeSize + 1;

      // Setup LZWTable
      var table = lzwTable();

      for (var i = 0; i < clearCode; i += 1) {
        table.add(String.fromCharCode(i) );
      }
      table.add(String.fromCharCode(clearCode) );
      table.add(String.fromCharCode(endCode) );

      var byteOut = byteArrayOutputStream();
      var bitOut = bitOutputStream(byteOut);

      // clear code
      bitOut.write(clearCode, bitLength);

      var dataIndex = 0;

      var s = String.fromCharCode(_data[dataIndex]);
      dataIndex += 1;

      while (dataIndex < _data.length) {

        var c = String.fromCharCode(_data[dataIndex]);
        dataIndex += 1;

        if (table.contains(s + c) ) {

          s = s + c;

        } else {

          bitOut.write(table.indexOf(s), bitLength);

          if (table.size() < 0xfff) {

            if (table.size() == (1 << bitLength) ) {
              bitLength += 1;
            }

            table.add(s + c);
          }

          s = c;
        }
      }

      bitOut.write(table.indexOf(s), bitLength);

      // end code
      bitOut.write(endCode, bitLength);

      bitOut.flush();

      return byteOut.toByteArray();
    };

    var lzwTable = function() {

      var _map = {};
      var _size = 0;

      var _this = {};

      _this.add = function(key) {
        if (_this.contains(key) ) {
          throw 'dup key:' + key;
        }
        _map[key] = _size;
        _size += 1;
      };

      _this.size = function() {
        return _size;
      };

      _this.indexOf = function(key) {
        return _map[key];
      };

      _this.contains = function(key) {
        return typeof _map[key] != 'undefined';
      };

      return _this;
    };

    return _this;
  };

  var createDataURL = function(width, height, getPixel) {
    var gif = gifImage(width, height);
    for (var y = 0; y < height; y += 1) {
      for (var x = 0; x < width; x += 1) {
        gif.setPixel(x, y, getPixel(x, y) );
      }
    }

    var b = byteArrayOutputStream();
    gif.write(b);

    var base64 = base64EncodeOutputStream();
    var bytes = b.toByteArray();
    for (var i = 0; i < bytes.length; i += 1) {
      base64.writeByte(bytes[i]);
    }
    base64.flush();

    return 'data:image/gif;base64,' + base64;
  };

  //---------------------------------------------------------------------
  // returns qrcode function.

  return qrcode;
}();

// multibyte support
!function() {

  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
    function toUTF8Array(str) {
      var utf8 = [];
      for (var i=0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
          utf8.push(0xc0 | (charcode >> 6),
              0x80 | (charcode & 0x3f));
        }
        else if (charcode < 0xd800 || charcode >= 0xe000) {
          utf8.push(0xe0 | (charcode >> 12),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
        // surrogate pair
        else {
          i++;
          // UTF-16 encodes 0x10000-0x10FFFF by
          // subtracting 0x10000 and splitting the
          // 20 bits of 0x0-0xFFFFF into two halves
          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
            | (str.charCodeAt(i) & 0x3ff));
          utf8.push(0xf0 | (charcode >>18),
              0x80 | ((charcode>>12) & 0x3f),
              0x80 | ((charcode>>6) & 0x3f),
              0x80 | (charcode & 0x3f));
        }
      }
      return utf8;
    }
    return toUTF8Array(s);
  };

}();

(function (factory) {
  if (typeof define === 'function' && define.amd) {
      define([], factory);
  } else if (typeof exports === 'object') {
      module.exports = factory();
  }
}(function () {
    return qrcode;
}));

;
(() => {
  "use strict";

  /* =========================================================
     CONFIG：全部可调参数
     - 食材表：id / 名称 / 颜色组 / 稀有度 / 抽卡权重 / 特殊效果
     - 配方表：基础 12、进阶 8、稀有 4、兜底 2
     - 稀有度掉率、传说分段、自动解锁阈值、动画时长
     ========================================================= */
  const CONFIG = {
    storagePrefix: "foodInc_v1_",

    // 颜色组用于料理以及卡面主色
    colors: {
      yellow: { name: "暖黄", hex: "#ffd84d", deep: "#9c7300", soft: "rgba(255, 216, 77, 0.18)" },
      white:  { name: "米白", hex: "#f2ebda", deep: "#8f8674", soft: "rgba(242, 235, 218, 0.16)" },
      red:    { name: "赤红", hex: "#ff5c69", deep: "#8f1828", soft: "rgba(255, 92, 105, 0.18)" },
      green:  { name: "翠绿", hex: "#74eda1", deep: "#157a3e", soft: "rgba(116, 237, 161, 0.18)" },
      brown:  { name: "褐土", hex: "#c18a4a", deep: "#6d431f", soft: "rgba(193, 138, 74, 0.18)" },
      gold:   { name: "金黄", hex: "#ffc247", deep: "#a56e00", soft: "rgba(255, 194, 71, 0.2)" },
      pink:   { name: "肉粉", hex: "#ff9eb5", deep: "#a43a55", soft: "rgba(255, 158, 181, 0.18)" },
      black:  { name: "墨黑", hex: "#7a4b96", deep: "#241229", soft: "rgba(112, 58, 158, 0.22)" },
      purple: { name: "绛紫", hex: "#c39bff", deep: "#5b2a99", soft: "rgba(195, 155, 255, 0.2)" }
    },

    // 稀有度权重。传说权重用于“传说池内部”的相对分配；
    // 是否允许出传说由 legendarySegments 的区间概率控制。
    rarity: {
      common:    { name: "普通", color: "#9aa0ae", glow: "rgba(154, 160, 174, 0.22)" },
      rare:      { name: "稀有", color: "#ffd447", glow: "rgba(255, 212, 71, 0.42)" },
      legendary: { name: "传说", color: "#c39bff", glow: "rgba(179, 124, 255, 0.55)" }
    },

    ingredients: [
      // 普通 8 种（初始解锁）
      { id: "egg",      name: "鸡蛋",   color: "yellow", rarity: "common", weight: 9.5, icon: "egg",      initialUnlocked: true,  special: null },
      { id: "rice",     name: "米饭",   color: "white",  rarity: "common", weight: 9.5, icon: "rice",     initialUnlocked: true,  special: null },
      { id: "tomato",   name: "番茄",   color: "red",    rarity: "common", weight: 9.5, icon: "tomato",   initialUnlocked: true,  special: null },
      { id: "scallion", name: "葱",     color: "green",  rarity: "common", weight: 9.5, icon: "scallion", initialUnlocked: true,  special: null },
      { id: "noodles",  name: "泡面",   color: "yellow", rarity: "common", weight: 9.5, icon: "noodles",  initialUnlocked: true,  special: null },
      { id: "potato",   name: "土豆",   color: "brown",  rarity: "common", weight: 9.5, icon: "potato",   initialUnlocked: true,  special: null },
      { id: "cabbage",  name: "白菜",   color: "green",  rarity: "common", weight: 9.5, icon: "cabbage",  initialUnlocked: true,  special: null },
      { id: "tofu",     name: "豆腐",   color: "white",  rarity: "common", weight: 9.5, icon: "tofu",     initialUnlocked: true,  special: null },

      // 稀有 6 种；初始解锁 4 种，剩余 2 种由自动解锁补入
      { id: "cheese",   name: "芝士",   color: "gold",   rarity: "rare", weight: 5.8, icon: "cheese",   initialUnlocked: true, special: null },
      { id: "luncheon", name: "午餐肉", color: "pink",   rarity: "rare", weight: 5.8, icon: "luncheon", initialUnlocked: true, special: null },
      { id: "spicy",    name: "辣条",   color: "red",    rarity: "rare", weight: 5.8, icon: "spicy",    initialUnlocked: true, special: null },
      { id: "shrimp",   name: "虾仁",   color: "pink",   rarity: "rare", weight: 5.8, icon: "shrimp",   initialUnlocked: true, special: null },
      { id: "mushroom", name: "香菇",   color: "brown",  rarity: "rare", weight: 5.8, icon: "mushroom", special: null },
      { id: "bacon",    name: "培根",   color: "pink",   rarity: "rare", weight: 5.8, icon: "bacon",    special: null },

      // 传说 2 种
      {
        id: "truffle",
        name: "松露",
        color: "black",
        rarity: "legendary",
        weight: 1.5,
        icon: "truffle",
        special: {
          type: "wildcard",
          name: "万能位",
          multiplier: 1.5,
          description: "可替代任意菜肴缺失的 1 种食材，该菜倍率 ×1.5"
        }
      },
      {
        id: "secret_sauce",
        name: "秘制酱料",
        color: "purple",
        rarity: "legendary",
        weight: 1.5,
        icon: "sauce",
        special: {
          type: "globalMultiplier",
          name: "秘制加成",
          multiplier: 1.3,
          description: "在手中时，本局所有已匹配菜肴倍率 ×1.3（可与松露叠加）"
        }
      }
    ],

    initialDrawCount: 5,
    maxDrawCount: 20,

    // 第一步抽卡：逐张弹出速度；第二步出锅可跳过
    draw: {
      cardIntervalMs: 230,
      cardInMs: 280,
      rareExtraMs: 240,
      legendaryExtraMs: 360,
      newExtraMs: 220
    },

    // 总分区间 → 传说食材总掉率。总分低于 500 时把传说从池中临时移除。
    legendarySegments: [
      { min: 0,    max: 499,  rate: 0.00, label: "总分 < 500" },
      { min: 500,  max: 1999, rate: 0.05, label: "500 ≤ 总分 < 2000" },
      { min: 2000, max: null, rate: 0.10, label: "总分 ≥ 2000" }
    ],
    truffleWildcardMultiplier: 1.5,
    secretSauceMultiplier: 1.3,

    dishTiers: {
      base:     { name: "基础", color: "#d8d2c3" },
      advanced: { name: "进阶", color: "#74c7ff" },
      rare:     { name: "稀有", color: "#ffd447" },
      fallback: { name: "兜底", color: "#b58cff" }
    },

    recipes: [
      /* ---------- 基础菜 12 道（2 食材） ---------- */
      {
        id: "tomato_egg", name: "番茄炒蛋", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { tomato: 1, egg: 1 },
        baseScore: 30, multiplier: 2.2, accent: "#ff9e45", iconIngredients: ["tomato", "egg"]
      },
      {
        id: "scallion_noodles", name: "葱油拌面", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { scallion: 1, noodles: 1 },
        baseScore: 20, multiplier: 2.0, accent: "#74eda1", iconIngredients: ["scallion", "noodles"]
      },
      {
        id: "cheese_noodles", name: "芝士泡面", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { cheese: 1, noodles: 1 },
        baseScore: 25, multiplier: 2.3, accent: "#ffd84d", iconIngredients: ["cheese", "noodles"]
      },
      {
        id: "cheese_rice", name: "芝士焗饭", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { cheese: 1, rice: 1 },
        baseScore: 35, multiplier: 2.3, accent: "#ffc247", iconIngredients: ["cheese", "rice"]
      },
      {
        id: "egg_rice", name: "蛋炒饭", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { egg: 1, rice: 1 },
        baseScore: 28, multiplier: 2.1, accent: "#ffd84d", iconIngredients: ["egg", "rice"]
      },
      {
        id: "potato_scallion", name: "土豆丝", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { potato: 1, scallion: 1 },
        baseScore: 22, multiplier: 1.9, accent: "#c18a4a", iconIngredients: ["potato", "scallion"]
      },
      {
        id: "cabbage_tofu", name: "白菜豆腐", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { cabbage: 1, tofu: 1 },
        baseScore: 18, multiplier: 1.8, accent: "#9edc9c", iconIngredients: ["cabbage", "tofu"]
      },
      {
        id: "spicy_rice", name: "辣味盖饭", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { spicy: 1, rice: 1 },
        baseScore: 26, multiplier: 2.1, accent: "#ff5c69", iconIngredients: ["spicy", "rice"]
      },
      {
        id: "bacon_egg", name: "培根煎蛋", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { bacon: 1, egg: 1 },
        baseScore: 32, multiplier: 2.3, accent: "#ff9eb5", iconIngredients: ["bacon", "egg"]
      },
      {
        id: "mushroom_egg", name: "香菇滑蛋", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { mushroom: 1, egg: 1 },
        baseScore: 30, multiplier: 2.2, accent: "#c18a4a", iconIngredients: ["mushroom", "egg"]
      },
      {
        id: "shrimp_egg", name: "虾仁滑蛋", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { shrimp: 1, egg: 1 },
        baseScore: 34, multiplier: 2.4, accent: "#ff9eb5", iconIngredients: ["shrimp", "egg"]
      },
      {
        id: "luncheon_rice", name: "午餐肉炒饭", tier: "base", rarity: "common", stream: null,
        matchType: "ingredients", requirements: { luncheon: 1, rice: 1 },
        baseScore: 30, multiplier: 2.2, accent: "#ff9eb5", iconIngredients: ["luncheon", "rice"]
      },

      /* ---------- 进阶菜 8 道（3 食材） ---------- */
      {
        id: "deluxe_noodles", name: "豪华泡面", tier: "advanced", rarity: "advanced", stream: "dark",
        matchType: "ingredients", requirements: { noodles: 1, luncheon: 1, spicy: 1 },
        baseScore: 70, multiplier: 4.5, accent: "#ff5c69", iconIngredients: ["noodles", "luncheon", "spicy"]
      },
      {
        id: "egg_fried_rice_deluxe", name: "蛋炒饭·豪华版", tier: "advanced", rarity: "advanced", stream: "home",
        matchType: "ingredients", requirements: { egg: 1, rice: 1, scallion: 1 },
        baseScore: 60, multiplier: 4.0, accent: "#ffd84d", iconIngredients: ["egg", "rice", "scallion"]
      },
      {
        id: "cheese_potato_bacon", name: "芝士焗土豆泥", tier: "advanced", rarity: "advanced", stream: "feast",
        matchType: "ingredients", requirements: { cheese: 1, potato: 1, bacon: 1 },
        baseScore: 75, multiplier: 4.2, accent: "#ffc247", iconIngredients: ["cheese", "potato", "bacon"]
      },
      {
        id: "shrimp_rice", name: "虾仁炒饭", tier: "advanced", rarity: "advanced", stream: "feast",
        matchType: "ingredients", requirements: { shrimp: 1, rice: 1, egg: 1 },
        baseScore: 80, multiplier: 4.5, accent: "#ff9eb5", iconIngredients: ["shrimp", "rice", "egg"]
      },
      {
        id: "mushroom_bacon_rice", name: "香菇培根饭", tier: "advanced", rarity: "advanced", stream: "feast",
        matchType: "ingredients", requirements: { mushroom: 1, rice: 1, bacon: 1 },
        baseScore: 72, multiplier: 4.2, accent: "#c18a4a", iconIngredients: ["mushroom", "rice", "bacon"]
      },
      {
        id: "spicy_tofu_cabbage", name: "辣味豆腐煲", tier: "advanced", rarity: "advanced", stream: "dark",
        matchType: "ingredients", requirements: { spicy: 1, tofu: 1, cabbage: 1 },
        baseScore: 65, multiplier: 3.8, accent: "#ff5c69", iconIngredients: ["spicy", "tofu", "cabbage"]
      },
      {
        id: "bacon_cheese_noodles", name: "培根芝士面", tier: "advanced", rarity: "advanced", stream: "feast",
        matchType: "ingredients", requirements: { bacon: 1, cheese: 1, noodles: 1 },
        baseScore: 78, multiplier: 4.3, accent: "#ffc247", iconIngredients: ["bacon", "cheese", "noodles"]
      },
      {
        id: "scallion_tofu_potato", name: "葱油豆腐", tier: "advanced", rarity: "advanced", stream: "home",
        matchType: "ingredients", requirements: { scallion: 1, tofu: 1, potato: 1 },
        baseScore: 55, multiplier: 3.5, accent: "#8ee38b", iconIngredients: ["scallion", "tofu", "potato"]
      },

      /* ---------- 稀有菜 4 道 ---------- */
      {
        id: "hell_ramen", name: "地狱拉面", tier: "rare", rarity: "rare", stream: null,
        matchType: "ingredients", requirements: { spicy: 2, noodles: 1, secret_sauce: 1 },
        baseScore: 180, multiplier: 9.0, accent: "#ff5c69", iconIngredients: ["noodles", "spicy", "secret_sauce"], isRare: true
      },
      {
        id: "truffle_feast", name: "松露宴", tier: "rare", rarity: "rare", stream: null,
        matchType: "ingredients", requirements: { truffle: 1, cheese: 1, shrimp: 1, bacon: 1 },
        baseScore: 220, multiplier: 11.0, accent: "#c39bff", iconIngredients: ["truffle", "cheese", "shrimp"], isRare: true
      },
      {
        id: "ultimate_dark", name: "黑暗料理·究极", tier: "rare", rarity: "rare", stream: null,
        matchType: "ingredients", requirements: { spicy:1, bacon:1, secret_sauce:1, beanpaste:1 },
        baseScore: 150, multiplier: 7.0, accent: "#b58cff", iconIngredients: ["spicy", "bacon"], isRare: true
      },

      /* ---------- 兜底菜 2 道（不占 24 道配额） ---------- */
      {
        id: "dark_cuisine", name: "黑暗料理", tier: "fallback", rarity: "fallback", stream: "dark",
        matchType: "anyFive", requirements: null,
        baseScore: 15, multiplier: 1.5, accent: "#b58cff", iconIngredients: null, fallback: true
      },

    ],

    // 自动解锁：第 n 次所需总分 = round(100 × 1.35^(n-1))
    unlock: {
      baseThreshold: 60,
      growth: 1.20,
      pityDraws: 2,
      toastMs: 2000,
      dishMultiplierBonus: 0.10,
      // 第 1/3/5/7 次解锁食材，第 2/4/6 次抽卡数 +1，第 8 次起强化已有菜肴
      ingredientOrdinals: Array.from({length:28},(_,i)=>i+1),
      drawOrdinals: Array.from({length:15},(_,i)=>2*i+2),
      dishBonusFromOrdinal: 8
    },

    fastForward: {
      defaultOn: false,
      multiplier: 0.3
    },

    hapticsEnabled: true,
    scoreFireThreshold: 500,

    timing: {
      // 抽卡 → 自动入锅
      cardIntervalMs: 250,
      popMs: 150,
      flyMs: 200,
      popEase: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      flyEase: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      potLandingScale: 0.34,

      // 锅盖
      lidCloseMs: 150,
      lidHoldMs: 420,
      lidOpenMs: 100,
      steamDelayMs: 0,

      // 揭晓
      revealIntervalMs: 500,
      rareDishHoldMs: 800,
      postRevealMs: 460,
      hitStopMs: 100,
      rareDishHitStopMs: 150,
      legendaryHitStopMs: 150,
      shakeMs: 150,
      dishInMs: 220,
      rareDishInMs: 420,
      flashMs: 180,
      rarityFlashMs: 320,

      // 普通速度专用节奏停顿（不参与快进缩放）
      normalSteamPauseMs: 400,
      normalResultPauseMs: 300,

      // 分数滚动
      roundScoreRollMs: 250,
      scoreGapMs: 200,
      totalScoreRollMs: 250,

      // 长按连续抽卡
      longPressIntervalMs: 800,

      // 其它动效
      steamMs: 500,
      potIconInMs: 180,
      handClearMs: 120,
      badgePulseMs: 600,
      fireBlinkMs: 680,
      potFireMs: 700
    },

    particles: {
      dishMinCount: 6,
      dishMaxCount: 10,
      dishSizePx: 4,
      dishDurationMs: 200,
      steamMinCount: 12,
      steamMaxCount: 16,
      steamDurationMs: 500,
      rareIngredientMinCount: 10,
      rareIngredientMaxCount: 14,
      legendaryIngredientMinCount: 18,
      legendaryIngredientMaxCount: 24,
      rareDishMinCount: 14,
      rareDishMaxCount: 20
    },

    audio: {
      enabledByDefault: true,
      masterVolume: 0.09,
      cardVolumeScale: 0.6,
      revealVolume: 0.52,
      rareCardVolume: 0.36,
      legendaryCardVolume: 0.46,
      rareDishVolume: 0.6,
      newPopVolume: 0.34,
      steamNoiseVolume: 0.025,
      steamNoiseDurationMs: 220
    }
  };

  /* =========================================================
     DOM
     ========================================================= */
  const dom = {
    game: document.getElementById("gameContainer"),
    totalScore: document.getElementById("totalScore"),
    scoreFire: document.getElementById("scoreFire"),
    roundScore: document.getElementById("roundScore"),
    drawStat: document.getElementById("drawStat"),
    ingredientStat: document.getElementById("ingredientStat"),
    unlockToast: document.getElementById("unlockToast"),
    collectionBtn: document.getElementById("collectionBtn"),
    collectionProgress: document.getElementById("collectionProgress"),
    soundToggle: document.getElementById("soundToggle"),
    potZone: document.getElementById("potZone"),
    potScene: document.getElementById("potScene"),
    potAssembly: document.getElementById("potAssembly"),
    potLid: document.getElementById("potLid"),
    ingredientTray: document.getElementById("ingredientTray"),
    potStatus: document.getElementById("potStatus"),
    dishBoard: document.getElementById("dishBoard"),
    steamLayer: document.getElementById("steamLayer"),
    particleLayer: document.getElementById("particleLayer"),
    handZone: document.getElementById("handZone"),
    handHint: document.getElementById("handHint"),
    handCount: document.getElementById("handCount"),
    handLayout: document.getElementById("handLayout"),
    drawBtn: document.getElementById("drawBtn"),
    drawLabel: document.getElementById("drawLabel"),
    drawSub: document.getElementById("drawSub"),
    skipBtn: document.getElementById("skipBtn"),
    fastBtn: document.getElementById("fastBtn"),
    fastLabel: document.getElementById("fastLabel"),
    screenFlash: document.getElementById("screenFlash"),
    rarityFlash: document.getElementById("rarityFlash"),
    drawParticleLayer: document.getElementById("drawParticleLayer"),
    liveStatus: document.getElementById("liveStatus"),
    flyingLayer: document.getElementById("flyingLayer"),
    collectionProgressTop: document.getElementById("collectionProgress"),
    codexOverlay: document.getElementById("codexOverlay"),
    codexClose: document.getElementById("codexClose"),
    codexTotal: document.getElementById("codexTotal"),
    codexIngredientTab: document.getElementById("codexIngredientTab"),
    codexDishTab: document.getElementById("codexDishTab"),
    codexIngredientCount: document.getElementById("codexIngredientCount"),
    codexDishCount: document.getElementById("codexDishCount"),
    codexBody: document.getElementById("codexBody"),
    resetBtn: document.getElementById("resetBtn"),
    newShowcase: document.getElementById("newShowcase"),
    newShowcaseKicker: document.getElementById("newShowcaseKicker"),
    newShowcaseTitle: document.getElementById("newShowcaseTitle"),
    newShowcaseSub: document.getElementById("newShowcaseSub"),
    newShowcaseList: document.getElementById("newShowcaseList"),
    newShowcaseConfirm: document.getElementById("newShowcaseConfirm"),
    debugPanel: document.getElementById("debugPanel"),
    debugClose: document.getElementById("debugClose"),
    dbgTotal: document.getElementById("dbgTotal"),
    dbgRound: document.getElementById("dbgRound"),
    dbgUnlocks: document.getElementById("dbgUnlocks"),
    dbgThreshold: document.getElementById("dbgThreshold"),
    dbgUnlocked: document.getElementById("dbgUnlocked"),
    dbgDraw: document.getElementById("dbgDraw"),
    dbgCodex: document.getElementById("dbgCodex"),
    dbgLegendary: document.getElementById("dbgLegendary")
  };

  CONFIG.ingredients.push(...[
  {
    "id": "carrot",
    "name": "胡萝卜",
    "color": "yellow",
    "rarity": "common",
    "weight": 9.5,
    "icon": "carrot"
  },
  {
    "id": "garlic",
    "name": "大蒜",
    "color": "white",
    "rarity": "common",
    "weight": 9.5,
    "icon": "garlic"
  },
  {
    "id": "chili",
    "name": "辣椒",
    "color": "red",
    "rarity": "common",
    "weight": 9.5,
    "icon": "chili"
  },
  {
    "id": "onion",
    "name": "洋葱",
    "color": "pink",
    "rarity": "common",
    "weight": 9.5,
    "icon": "onion"
  },
  {
    "id": "broccoli",
    "name": "西兰花",
    "color": "green",
    "rarity": "common",
    "weight": 9.5,
    "icon": "broccoli"
  },
  {
    "id": "pumpkin",
    "name": "南瓜",
    "color": "yellow",
    "rarity": "common",
    "weight": 9.5,
    "icon": "pumpkin"
  },
  {
    "id": "aubergine",
    "name": "茄子",
    "color": "black",
    "rarity": "common",
    "weight": 9.5,
    "icon": "aubergine"
  },
  {
    "id": "enoki",
    "name": "金针菇",
    "color": "white",
    "rarity": "common",
    "weight": 9.5,
    "icon": "enoki"
  },
  {
    "id": "soy",
    "name": "酱油",
    "color": "brown",
    "rarity": "common",
    "weight": 9.5,
    "icon": "soy"
  },
  {
    "id": "pea",
    "name": "豌豆",
    "color": "green",
    "rarity": "common",
    "weight": 9.5,
    "icon": "pea"
  },
  {
    "id": "bamboo",
    "name": "竹笋",
    "color": "white",
    "rarity": "common",
    "weight": 9.5,
    "icon": "bamboo"
  },
  {
    "id": "fish",
    "name": "鲜鱼",
    "color": "white",
    "rarity": "common",
    "weight": 9.5,
    "icon": "fish"
  },
  {
    "id": "crab",
    "name": "螃蟹",
    "color": "red",
    "rarity": "rare",
    "weight": 5.8,
    "icon": "crab"
  },
  {
    "id": "scallop",
    "name": "扇贝",
    "color": "white",
    "rarity": "rare",
    "weight": 5.8,
    "icon": "scallop"
  },
  {
    "id": "oyster",
    "name": "生蚝",
    "color": "white",
    "rarity": "rare",
    "weight": 5.8,
    "icon": "oyster"
  },
  {
    "id": "beef",
    "name": "牛排",
    "color": "pink",
    "rarity": "rare",
    "weight": 5.8,
    "icon": "beef"
  },
  {
    "id": "chicken",
    "name": "鸡腿",
    "color": "yellow",
    "rarity": "common",
    "weight": 9.5,
    "icon": "chicken"
  },
  {
    "id": "sausage",
    "name": "香肠",
    "color": "red",
    "rarity": "common",
    "weight": 9.5,
    "icon": "sausage"
  },
  {
    "id": "meatball",
    "name": "肉丸",
    "color": "brown",
    "rarity": "common",
    "weight": 9.5,
    "icon": "meatball"
  },
  {
    "id": "lotus",
    "name": "莲藕",
    "color": "white",
    "rarity": "common",
    "weight": 9.5,
    "icon": "lotus"
  },
  {
    "id": "naruto",
    "name": "鱼板",
    "color": "pink",
    "rarity": "common",
    "weight": 9.5,
    "icon": "naruto"
  },
  {
    "id": "surimi",
    "name": "蟹柳",
    "color": "pink",
    "rarity": "rare",
    "weight": 5.8,
    "icon": "surimi"
  },
  {
    "id": "ginger",
    "name": "生姜",
    "color": "yellow",
    "rarity": "common",
    "weight": 9.5,
    "icon": "ginger"
  },
  {
    "id": "beanpaste",
    "name": "豆瓣酱",
    "color": "red",
    "rarity": "rare",
    "weight": 5.8,
    "icon": "beanpaste"
  }
]);
  CONFIG.recipes.push(...[
    {"id": "dish_蒜香西兰花", "name": "蒜香西兰花", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"broccoli": 1, "garlic": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_南瓜浓汤", "name": "南瓜浓汤", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"pumpkin": 1, "onion": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_番茄浓汤", "name": "番茄浓汤", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"tomato": 1, "onion": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_香酥鸡腿", "name": "香酥鸡腿", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"chicken": 1, "ginger": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_炭烤牛排", "name": "炭烤牛排", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"beef": 1, "garlic": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_酱油炒饭", "name": "酱油炒饭", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"rice": 1, "soy": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_葱香煎鱼", "name": "葱香煎鱼", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"fish": 1, "scallion": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_蟹肉饭", "name": "蟹肉饭", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"rice": 1, "crab": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_蟹柳饭团", "name": "蟹柳饭团", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"rice": 1, "surimi": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_豌豆拌饭", "name": "豌豆拌饭", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"pea": 1, "rice": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_莲藕肉丸", "name": "莲藕肉丸", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"lotus": 1, "meatball": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_蒜蓉扇贝", "name": "蒜蓉扇贝", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"garlic": 1, "scallop": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_青葱生蚝", "name": "青葱生蚝", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"oyster": 1, "scallion": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_香肠炒蛋", "name": "香肠炒蛋", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"sausage": 1, "egg": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_鱼板拉面", "name": "鱼板拉面", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"naruto": 1, "noodles": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_胡萝卜煎蛋", "name": "胡萝卜煎蛋", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"carrot": 1, "egg": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_金针菇卷", "name": "金针菇卷", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"enoki": 1, "bacon": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_酱烧茄子", "name": "酱烧茄子", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"aubergine": 1, "soy": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_红油竹笋", "name": "红油竹笋", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"bamboo": 1, "beanpaste": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_麻辣豆腐", "name": "麻辣豆腐", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"tofu": 1, "chili": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_洋葱肉片", "name": "洋葱肉片", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"onion": 1, "beef": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_鸡汁白菜", "name": "鸡汁白菜", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"chicken": 1, "cabbage": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_蒜香虾仁", "name": "蒜香虾仁", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"shrimp": 1, "garlic": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_芝士薯条", "name": "芝士薯条", "tier": "base", "baseScore": 32, "multiplier": 2, "requirements": {"cheese": 1, "potato": 1}, "matchType": "ingredients", "rarity": "base", "isRare": false},
    {"id": "dish_辣子鸡", "name": "辣子鸡", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"chili": 1, "chicken": 1, "ginger": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_豆腐炖肉", "name": "豆腐炖肉", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"tofu": 1, "meatball": 1, "soy": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_南瓜烩饭", "name": "南瓜烩饭", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"pumpkin": 1, "rice": 1, "carrot": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_日式便当", "name": "日式便当", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"rice": 1, "fish": 1, "egg": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_炸鸡便当", "name": "炸鸡便当", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"chicken": 1, "rice": 1, "broccoli": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_咖喱牛肉饭", "name": "咖喱牛肉饭", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"beef": 1, "potato": 1, "rice": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_香肠炒面", "name": "香肠炒面", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"sausage": 1, "noodles": 1, "cabbage": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_什锦炒面", "name": "什锦炒面", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"noodles": 1, "carrot": 1, "onion": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_双菇面", "name": "双菇面", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"enoki": 1, "mushroom": 1, "noodles": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_蔬菜烘蛋", "name": "蔬菜烘蛋", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"egg": 1, "broccoli": 1, "onion": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_番茄炖菜", "name": "番茄炖菜", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"tomato": 1, "aubergine": 1, "garlic": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_蟹黄豆腐", "name": "蟹黄豆腐", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"crab": 1, "egg": 1, "tofu": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_蒜香烤串", "name": "蒜香烤串", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"garlic": 1, "sausage": 1, "onion": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_鲜笋炖鸡", "name": "鲜笋炖鸡", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"bamboo": 1, "chicken": 1, "mushroom": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_红油鱼片", "name": "红油鱼片", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"fish": 1, "beanpaste": 1, "chili": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_葱香肉丸汤", "name": "葱香肉丸汤", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"meatball": 1, "scallion": 1, "ginger": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_海味寿司", "name": "海味寿司", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"rice": 1, "shrimp": 1, "surimi": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_铁板双鲜", "name": "铁板双鲜", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"oyster": 1, "scallop": 1, "garlic": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_蜜烤南瓜派", "name": "蜜烤南瓜派", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"pumpkin": 1, "egg": 1, "cheese": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_三色蔬菜汤", "name": "三色蔬菜汤", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"broccoli": 1, "pea": 1, "carrot": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_莲藕鸡汤", "name": "莲藕鸡汤", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"chicken": 1, "lotus": 1, "ginger": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_海鲜拉面", "name": "海鲜拉面", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"noodles": 1, "naruto": 1, "shrimp": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_酱爆肉丸", "name": "酱爆肉丸", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"beanpaste": 1, "meatball": 1, "onion": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_鲜虾春卷", "name": "鲜虾春卷", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"shrimp": 1, "cabbage": 1, "carrot": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_椒盐牛排", "name": "椒盐牛排", "tier": "advanced", "baseScore": 63, "multiplier": 3.4, "requirements": {"beef": 1, "chili": 1, "garlic": 1}, "matchType": "ingredients", "rarity": "advanced", "isRare": false},
    {"id": "dish_牛肉盖饭", "name": "牛肉盖饭", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"beef": 1, "rice": 1, "onion": 1, "soy": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_暖冬炖锅", "name": "暖冬炖锅", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"potato": 1, "carrot": 1, "meatball": 1, "onion": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_番茄牛肉锅", "name": "番茄牛肉锅", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"beef": 1, "tomato": 1, "onion": 1, "potato": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_日式关东煮", "name": "日式关东煮", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"naruto": 1, "tofu": 1, "bamboo": 1, "meatball": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_寿司拼盘", "name": "寿司拼盘", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"rice": 1, "fish": 1, "shrimp": 1, "crab": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_丰收蔬菜汤", "name": "丰收蔬菜汤", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"pumpkin": 1, "carrot": 1, "broccoli": 1, "pea": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_豪华烧烤", "name": "豪华烧烤", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"beef": 1, "chicken": 1, "sausage": 1, "onion": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_海陆双拼", "name": "海陆双拼", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"chicken": 1, "shrimp": 1, "rice": 1, "egg": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_麻辣香锅", "name": "麻辣香锅", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"beanpaste": 1, "chili": 1, "lotus": 1, "enoki": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_金汤海鲜面", "name": "金汤海鲜面", "tier": "rare", "baseScore": 110, "multiplier": 5, "requirements": {"noodles": 1, "crab": 1, "scallop": 1, "naruto": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_五彩蛋包饭", "name": "五彩蛋包饭", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"rice": 1, "egg": 1, "carrot": 1, "pea": 1, "sausage": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_蒜蓉海鲜盘", "name": "蒜蓉海鲜盘", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"garlic": 1, "oyster": 1, "shrimp": 1, "scallop": 1, "crab": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_乡村便当", "name": "乡村便当", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"rice": 1, "chicken": 1, "egg": 1, "broccoli": 1, "carrot": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_奶香杂菌锅", "name": "奶香杂菌锅", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"cheese": 1, "mushroom": 1, "enoki": 1, "tofu": 1, "onion": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_山珍炖鸡", "name": "山珍炖鸡", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"chicken": 1, "mushroom": 1, "bamboo": 1, "ginger": 1, "lotus": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_牛排大餐", "name": "牛排大餐", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"beef": 1, "potato": 1, "broccoli": 1, "onion": 1, "carrot": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_五味烤串", "name": "五味烤串", "tier": "rare", "baseScore": 113, "multiplier": 5, "requirements": {"sausage": 1, "beef": 1, "chili": 1, "onion": 1, "chicken": 1}, "matchType": "ingredients", "rarity": "rare", "isRare": false},
    {"id": "dish_海风寿司宴", "name": "海风寿司宴", "tier": "epic", "baseScore": 238, "multiplier": 8, "requirements": {"rice": 2, "fish": 1, "shrimp": 1, "crab": 1, "surimi": 1}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_超级豪华炒饭", "name": "超级豪华炒饭", "tier": "epic", "baseScore": 238, "multiplier": 8, "requirements": {"rice": 1, "egg": 1, "shrimp": 1, "luncheon": 1, "scallion": 1, "carrot": 1}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_地狱魔王锅", "name": "地狱魔王锅", "tier": "legend", "baseScore": 434, "multiplier": 13, "requirements": {"spicy": 2, "chili": 2, "beef": 1, "tofu": 1, "noodles": 1, "secret_sauce": 1}, "matchType": "ingredients", "rarity": "legend", "isRare": true},
    {"id": "dish_黄金帝王宴", "name": "黄金帝王宴", "tier": "myth", "baseScore": 780, "multiplier": 23, "requirements": {"rice": 2, "egg": 2, "shrimp": 1, "beef": 1, "truffle": 1, "cheese": 1, "scallion": 1, "secret_sauce": 1}, "matchType": "ingredients", "rarity": "myth", "isRare": true},
    {"id": "dish_山野六珍", "name": "山野六珍", "tier": "epic", "baseScore": 238, "multiplier": 8, "requirements": {"mushroom": 1, "bamboo": 1, "@veg": 4}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_渔港大拼盘", "name": "渔港大拼盘", "tier": "epic", "baseScore": 238, "multiplier": 8, "requirements": {"fish": 1, "@sea": 4, "@spice": 1}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_炭火狂欢", "name": "炭火狂欢", "tier": "epic", "baseScore": 238, "multiplier": 8, "requirements": {"beef": 1, "@meat": 3, "@veg": 2}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_田园鸡汤", "name": "田园鸡汤", "tier": "epic", "baseScore": 238, "multiplier": 8, "requirements": {"chicken": 1, "ginger": 1, "@veg": 4}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_红汤七味锅", "name": "红汤七味锅", "tier": "epic", "baseScore": 241, "multiplier": 8, "requirements": {"beanpaste": 1, "chili": 1, "@meat": 2, "@veg": 3}, "matchType": "ingredients", "rarity": "epic", "isRare": true},
    {"id": "dish_深海龙宫宴", "name": "深海龙宫宴", "tier": "legend", "baseScore": 434, "multiplier": 13, "requirements": {"shrimp": 2, "@sea": 3, "@veg": 2, "@spice": 1}, "matchType": "ingredients", "rarity": "legend", "isRare": true},
    {"id": "dish_皇家牛排套餐", "name": "皇家牛排套餐", "tier": "legend", "baseScore": 434, "multiplier": 13, "requirements": {"beef": 2, "@veg": 3, "@spice": 1, "@grain": 1, "@sea": 1}, "matchType": "ingredients", "rarity": "legend", "isRare": true},
    {"id": "dish_金秋九鲜宴", "name": "金秋九鲜宴", "tier": "legend", "baseScore": 437, "multiplier": 13, "requirements": {"pumpkin": 1, "crab": 1, "@sea": 2, "@veg": 3, "@meat": 1, "@grain": 1}, "matchType": "ingredients", "rarity": "legend", "isRare": true},
    {"id": "dish_星夜十全锅", "name": "星夜十全锅", "tier": "myth", "baseScore": 780, "multiplier": 23, "requirements": {"secret_sauce": 1, "truffle": 1, "crab": 1, "@sea": 3, "@meat": 3, "@veg": 1}, "matchType": "ingredients", "rarity": "myth", "isRare": true},
    {"id": "dish_暗黑料理·最终形态", "name": "暗黑料理·最终形态", "tier": "myth", "baseScore": 786, "multiplier": 23, "requirements": {"spicy": 2, "secret_sauce": 1, "truffle": 1, "@meat": 3, "@sea": 3, "@spice": 2}, "matchType": "ingredients", "rarity": "myth", "isRare": true}
  ]);
  const groups={
    veg:"carrot onion broccoli pumpkin aubergine enoki pea bamboo lotus tomato potato cabbage mushroom",
    sea:"shrimp fish crab scallop oyster naruto surimi",
    meat:"beef chicken sausage meatball bacon luncheon",
    grain:"rice noodles",
    spice:"ginger beanpaste soy garlic chili scallion spicy"
  };
  const groupLabels={veg:"蔬菜菌菇",sea:"海鲜",meat:"肉类",grain:"主食",spice:"调味"};
  for(const [group,ids] of Object.entries(groups)){
    for(const id of ids.split(" ")) CONFIG.ingredients.find(i=>i.id===id).group=group;
  }
  Object.assign(CONFIG.dishTiers,{
    base:{name:"普通",color:"#ffe8bc"},advanced:{name:"精良",color:"#83eaaa"},
    rare:{name:"稀有",color:"#83cbff"},epic:{name:"史诗",color:"#d69cff"},
    legend:{name:"传说",color:"#ffcd43"},myth:{name:"神话",color:"#ff8fc1"}
  });
  const dishNames=[["黄金厚蛋烧", "云朵滑蛋吐司", "火山蛋包饭"], ["山路饭团", "锅气弹跳饭", "糯米白帝城"], ["日落番茄汤", "番茄藏宝盅", "赤潮喷泉"], ["月牙葱饼", "破晓葱包", "翡翠葱塔"], ["深夜拉面", "铁板跳舞面", "凌空金丝面"], ["海盐薯条", "黄油风琴薯", "薯王金字塔"], ["碧玉烧卖", "白菜福袋", "霜降翡翠莲"], ["脆皮金砖", "麻婆点灯", "白玉迷城"], ["牧场切片", "熔岩奶酪锅", "芝士日食"], ["火腿焗吐司", "饭团穿西装", "午餐肉神殿"], ["红油签桶", "辣条裹被子", "炎魔烤签"], ["水晶虾球", "天妇罗瀑布", "珊瑚虾后冠"], ["雨后焖菇", "蘑菇酥皮派", "林中小屋"], ["培根芦笋卷", "爆汁巨无霸", "烟熏玫瑰"], ["黑松露烩饭", "月蚀宽面", "地底黑钻冠"], ["酱香拌面", "流心酱包", "星云秘釜"], ["兔子切角糕", "晨光胡萝卜汁", "胡萝卜精的生日"], ["蒜蓉金吐司", "蒜香弹牙虾", "蒜瓣开花"], ["青红酿椒", "沸腾辣汤", "喷火龙卷"], ["咔嚓洋葱圈", "焗烤洋葱汤", "摩天洋葱轮"], ["树梢沙拉", "芝士焗花球", "口袋森林"], ["暖阳南瓜汤", "万圣南瓜派", "午夜南瓜车"], ["炭火烤茄", "紫衣糯米卷", "茄子渡船"], ["金针酥", "培根束腰卷", "金针烟花"], ["酱油锅巴饭", "琥珀酱烧肉", "盘龙酱骨"], ["青豆浓汤", "绿野可乐饼", "豌豆城堡"], ["油焖春笋", "竹筒香饭", "竹林听雨"], ["香煎河鱼", "刺身小舟", "锦鲤跃龙门"], ["清蒸大闸蟹", "蟹黄暖锅", "蟹将军御座"], ["蒜香扇贝", "炭烤贝串", "月光藏珠"], ["岩烧生蚝", "酥炸蚝仔", "潮汐蚝塔"], ["黑椒牛排", "双层牛堡", "王冠战斧"], ["窑烤鸡腿", "脆皮鸡腿堡", "浴火凤凰"], ["焦香肠串", "街角热狗", "香肠摩天轮"], ["红烧狮子头", "肉丸意面", "丸子雪崩"], ["荷塘藕片", "桂花糯米藕", "莲台夜宴"], ["鱼板清汤", "鸣门豚骨面", "漩涡祭坛"], ["蟹柳握寿司", "海苔蟹卷", "蟹柳要塞"], ["姜茶暖手杯", "姜饼小人", "姜糖雪屋"], ["豆瓣炸酱面", "红油豆瓣煲", "赤豆熔山"]];
  const ingredientNames={
    cheese:"月融芝士",luncheon:"午睡罐肉",spicy:"龙息辣条",shrimp:"彗尾虾仁",
    mushroom:"梦游香菇",bacon:"雷烤培根",truffle:"黑洞松露",secret_sauce:"悖论秘酱",
    crab:"横行星蟹",scallop:"传声扇贝",oyster:"潮汐生蚝",beef:"陨铁牛排",surimi:"伪装蟹柳",beanpaste:"暴走豆瓣"
  };
  CONFIG.ingredients.forEach((ingredient,index)=>{
    const id=ingredient.id;
    if(ingredientNames[id]){
      ingredient.originalName=ingredient.name;
      ingredient.name=ingredientNames[id];
    }
    for(const n of [3,4,5]){
      const tier=n===3?"rare":"epic";
      CONFIG.recipes.push({
        id:"combo_"+id+"_"+n,name:dishNames[index][n-3],
        combo:n,ingredient:id,requirements:{[id]:n},tier,rarity:tier,matchType:"combo",
        baseScore:n===5?190:90,multiplier:[5,7,15][n-3],isRare:true,iconIngredients:[id]
      });
    }
  });
  ["草莓熔心布丁","月海水晶糕","抹茶云顶杯","金苹果日晷"].forEach((name,i)=>{
    CONFIG.recipes.push({id:"treat_"+(20+i),name,gift:(i+1)*10,
      tier:"gift",rarity:"gift",matchType:"gift",multiplier:1,baseScore:0});
  });
  CONFIG.dishTiers.gift={name:"纪念甜点",color:"#ffaecc"};
  // Ordered by atlas, then row, then column. Shared with ingredient CSS.
  const atlasIds=["egg", "rice", "tomato", "cabbage", "truffle", "mushroom", "spicy", "cheese", "tomato_egg", "egg_rice", "scallion_noodles", "combo_egg_3", "combo_egg_5", "dish_深海龙宫宴", "dish_星夜十全锅", "combo_chicken_5", "scallion", "noodles", "potato", "tofu", "luncheon", "shrimp", "bacon", "secret_sauce", "carrot", "garlic", "chili", "onion", "broccoli", "pumpkin", "aubergine", "enoki", "soy", "pea", "bamboo", "fish", "crab", "scallop", "oyster", "beef", "chicken", "sausage", "meatball", "lotus", "naruto", "surimi", "ginger", "beanpaste", "cheese_noodles", "cheese_rice", "potato_scallion", "cabbage_tofu", "spicy_rice", "bacon_egg", "mushroom_egg", "shrimp_egg", "luncheon_rice", "deluxe_noodles", "egg_fried_rice_deluxe", "cheese_potato_bacon", "shrimp_rice", "mushroom_bacon_rice", "spicy_tofu_cabbage", "bacon_cheese_noodles", "scallion_tofu_potato", "hell_ramen", "truffle_feast", "ultimate_dark", "dark_cuisine", "dish_蒜香西兰花", "dish_南瓜浓汤", "dish_番茄浓汤", "dish_香酥鸡腿", "dish_炭烤牛排", "dish_酱油炒饭", "dish_葱香煎鱼", "dish_蟹肉饭", "dish_蟹柳饭团", "dish_豌豆拌饭", "dish_莲藕肉丸", "dish_蒜蓉扇贝", "dish_青葱生蚝", "dish_香肠炒蛋", "dish_鱼板拉面", "dish_胡萝卜煎蛋", "dish_金针菇卷", "dish_酱烧茄子", "dish_红油竹笋", "dish_麻辣豆腐", "dish_洋葱肉片", "dish_鸡汁白菜", "dish_蒜香虾仁", "dish_芝士薯条", "dish_辣子鸡", "dish_豆腐炖肉", "dish_南瓜烩饭", "dish_日式便当", "dish_炸鸡便当", "dish_咖喱牛肉饭", "dish_香肠炒面", "dish_什锦炒面", "dish_双菇面", "dish_蔬菜烘蛋", "dish_番茄炖菜", "dish_蟹黄豆腐", "dish_蒜香烤串", "dish_鲜笋炖鸡", "dish_红油鱼片", "dish_葱香肉丸汤", "dish_海味寿司", "dish_铁板双鲜", "dish_蜜烤南瓜派", "dish_三色蔬菜汤", "dish_莲藕鸡汤", "dish_海鲜拉面", "dish_酱爆肉丸", "dish_鲜虾春卷", "dish_椒盐牛排", "dish_牛肉盖饭", "dish_暖冬炖锅", "dish_番茄牛肉锅", "dish_日式关东煮", "dish_寿司拼盘", "dish_丰收蔬菜汤", "dish_豪华烧烤", "dish_海陆双拼", "dish_麻辣香锅", "dish_金汤海鲜面", "dish_五彩蛋包饭", "dish_蒜蓉海鲜盘", "dish_乡村便当", "dish_奶香杂菌锅", "dish_山珍炖鸡", "dish_牛排大餐", "dish_五味烤串", "dish_海风寿司宴", "dish_超级豪华炒饭", "dish_地狱魔王锅", "dish_黄金帝王宴", "dish_山野六珍", "dish_渔港大拼盘", "dish_炭火狂欢", "dish_田园鸡汤", "dish_红汤七味锅", "dish_皇家牛排套餐", "dish_金秋九鲜宴", "dish_暗黑料理·最终形态", "combo_egg_4", "combo_rice_3", "combo_rice_4", "combo_rice_5", "combo_tomato_3", "combo_tomato_4", "combo_tomato_5", "combo_scallion_3", "combo_scallion_4", "combo_scallion_5", "combo_noodles_3", "combo_noodles_4", "combo_noodles_5", "combo_potato_3", "combo_potato_4", "combo_potato_5", "combo_cabbage_3", "combo_cabbage_4", "combo_cabbage_5", "combo_tofu_3", "combo_tofu_4", "combo_tofu_5", "combo_cheese_3", "combo_cheese_4", "combo_cheese_5", "combo_luncheon_3", "combo_luncheon_4", "combo_luncheon_5", "combo_spicy_3", "combo_spicy_4", "combo_spicy_5", "combo_shrimp_3", "combo_shrimp_4", "combo_shrimp_5", "combo_mushroom_3", "combo_mushroom_4", "combo_mushroom_5", "combo_bacon_3", "combo_bacon_4", "combo_bacon_5", "combo_truffle_3", "combo_truffle_4", "combo_truffle_5", "combo_secret_sauce_3", "combo_secret_sauce_4", "combo_secret_sauce_5", "combo_carrot_3", "combo_carrot_4", "combo_carrot_5", "combo_garlic_3", "combo_garlic_4", "combo_garlic_5", "combo_chili_3", "combo_chili_4", "combo_chili_5", "combo_onion_3", "combo_onion_4", "combo_onion_5", "combo_broccoli_3", "combo_broccoli_4", "combo_broccoli_5", "combo_pumpkin_3", "combo_pumpkin_4", "combo_pumpkin_5", "combo_aubergine_3", "combo_aubergine_4", "combo_aubergine_5", "combo_enoki_3", "combo_enoki_4", "combo_enoki_5", "combo_soy_3", "combo_soy_4", "combo_soy_5", "combo_pea_3", "combo_pea_4", "combo_pea_5", "combo_bamboo_3", "combo_bamboo_4", "combo_bamboo_5", "combo_fish_3", "combo_fish_4", "combo_fish_5", "combo_crab_3", "combo_crab_4", "combo_crab_5", "combo_scallop_3", "combo_scallop_4", "combo_scallop_5", "combo_oyster_3", "combo_oyster_4", "combo_oyster_5", "combo_beef_3", "combo_beef_4", "combo_beef_5", "combo_chicken_3", "combo_chicken_4", "combo_sausage_3", "combo_sausage_4", "combo_sausage_5", "combo_meatball_3", "combo_meatball_4", "combo_meatball_5", "combo_lotus_3", "combo_lotus_4", "combo_lotus_5", "combo_naruto_3", "combo_naruto_4", "combo_naruto_5", "combo_surimi_3", "combo_surimi_4", "combo_surimi_5", "combo_ginger_3", "combo_ginger_4", "combo_ginger_5", "combo_beanpaste_3", "combo_beanpaste_4", "combo_beanpaste_5", "treat_20", "treat_21", "treat_22", "treat_23"];
  const atlasIndex=new Map(atlasIds.map((id,i)=>[id,i]));
  for(const item of [...CONFIG.ingredients,...CONFIG.recipes]){
    if(!atlasIndex.has(item.id))throw Error("缺少素材 "+item.id);
    item.plate=atlasIndex.get(item.id);
  }

  const unlockOrder="mushroom bacon truffle carrot secret_sauce chicken crab garlic beef chili scallop onion oyster broccoli surimi pumpkin beanpaste".split(" ");
  const unlockQueue=CONFIG.ingredients.slice().sort((a,b)=>{
    const rank=x=>unlockOrder.includes(x.id)?unlockOrder.indexOf(x.id):100;
    return rank(a)-rank(b);
  });

  for(const recipe of CONFIG.recipes){
    recipe.accent=CONFIG.dishTiers[recipe.tier].color;
    recipe.parts=Object.entries(recipe.requirements||{});
  }

  // A featured ingredient is rolled once per hand, not once per card.
  function rollHand(pool,count,legendRate,random=Math.random,prefer=[]){
    const ordinary=pool.filter(x=>x.rarity!=="legendary");
    const legends=pool.filter(x=>x.rarity==="legendary");
    const weight=x=>x.weight*(prefer.includes(x.id)?3:1);
    const total=ordinary.reduce((n,x)=>n+weight(x),0);
    function normal(){
      let roll=random()*total;
      for(const x of ordinary) if((roll-=weight(x))<=0) return x;
      return ordinary[0];
    }
    const featured=normal(), luck=random();
    const focus=luck < .004 ? .415 : luck < .135 ? .185 : .052;
    const out=[];
    for(let i=0;i<count;i++){
      if(legends.length && random()<legendRate) out.push(legends[Math.floor(random()*legends.length)]);
      else if(random()<focus) out.push(featured);
      else if(i && random()<.042){
        const repeat=out[Math.floor(random()*i)];
        out.push(repeat.rarity==="legendary"?normal():repeat);
      }else out.push(normal());
    }
    return out;
  }
  const initialUnlockedIds = CONFIG.ingredients
    .filter((ingredient) => ingredient.initialUnlocked)
    .map((ingredient) => ingredient.id);
  const ingredientById = new Map(CONFIG.ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const recipeById = new Map(CONFIG.recipes.map((recipe) => [recipe.id, recipe]));

  /* =========================================================
     状态
     ========================================================= */
  const state = {
    phase: "ready", // ready | drawing | drawn | showcase | cooking | revealing | scoring
    totalScore: 0,
    displayTotal: 0,
    roundScore: 0,
    displayRound: 0,
    drawCount: CONFIG.initialDrawCount,
    unlockedIngredients: new Set(initialUnlockedIds),
    upgrades: 0,
    dishBonuses: {},
    discoveredIngredients: new Set(initialUnlockedIds),
    discoveredDishes: new Set(),
    firstAchieved: {},
    drawsSinceUpgrade: 0,
    fastForward: CONFIG.fastForward.defaultOn,
    speedMultiplier: CONFIG.fastForward.defaultOn ? CONFIG.fastForward.multiplier : 1,
    holdActive: false,
    holdPointerId: null,
    locked: false,
    codexOpen: false,
    codexTab: "ingredients",
    debugVisible: false,
    debugClicks: 0,
    currentHand: [],
    currentDishes: [],
    currentResult: null,
    pendingNewIngredients: [],
    pendingNewDishes: [],
    skipCurrent: false,
    roundId: 0,
    lastActionAt: 0,
    newBadgesActive: false
  };

  let uidCounter = 0;
  let holdTimer = 0;
  let shakeTimer = 0;
  let hitstopTimer = 0;
  let flashTimer = 0;
  let rarityFlashTimer = 0;
  let unlockToastTimer = 0;
  let debugTapTimer = 0;
  let skipWaiters = [];
  let newShowcaseResolver = null;
  let showcaseKind = "ingredients";

  /* =========================================================
     工具
     ========================================================= */
  const t = (ms) => (ms <= 0 ? 0 : Math.max(1, Math.round(ms * state.speedMultiplier)));

  function sleepDuration(ms) {
    if (ms <= 0 || state.skipCurrent) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        const index = skipWaiters.indexOf(finish);
        if (index >= 0) skipWaiters.splice(index, 1);
        resolve();
      };
      const timer = window.setTimeout(finish, ms);
      skipWaiters.push(finish);
    });
  }

  const sleepT = (ms) => sleepDuration(t(ms));
  const sleepPause = (ms) => sleepDuration(ms);

  function requestSkip() {
    if (state.skipCurrent) return;
    state.skipCurrent = true;
    const waiters = skipWaiters.splice(0);
    waiters.forEach((finish) => finish());
    updateDrawButton();
  }

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function formatInt(value) {
    return String(Math.max(0, Math.round(value))).padStart(4, "0");
  }

  function formatMultiplier(value) {
    const rounded = round2(value);
    if (Number.isInteger(rounded)) return String(rounded);
    return String(rounded).replace(/0+$/, "").replace(/\.$/, "");
  }

  function formatTime(timestamp) {
    if (!timestamp) return "初始";
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return "初始";
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mi = String(date.getMinutes()).padStart(2, "0");
    return `${mm}-${dd} ${hh}:${mi}`;
  }

  function weightedPick(items, getWeight) {
    let total = 0;
    for (const item of items) {
      const weight = Math.max(0, Number(getWeight(item)) || 0);
      total += weight;
    }
    if (total <= 0) return items[Math.floor(Math.random() * items.length)] || null;
    let roll = Math.random() * total;
    for (const item of items) {
      const weight = Math.max(0, Number(getWeight(item)) || 0);
      roll -= weight;
      if (roll <= 0) return item;
    }
    return items[items.length - 1] || null;
  }

  function shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function getIngredient(id) {
    return ingredientById.get(id) || null;
  }

  function getRecipe(id) {
    return recipeById.get(id) || null;
  }

  function getColor(ingredient) {
    return CONFIG.colors[ingredient.color] || CONFIG.colors.white;
  }

  function iconClassForIngredient(ingredientOrId) {
    const ingredient = typeof ingredientOrId === "string" ? getIngredient(ingredientOrId) : ingredientOrId;
    return ingredient ? ingredient.icon || ingredient.id : "egg";
  }

  function getLegendarySegment(total) {
    for (const segment of CONFIG.legendarySegments) {
      if (total >= segment.min && (segment.max === null || total <= segment.max)) {
        return segment;
      }
    }
    return CONFIG.legendarySegments[CONFIG.legendarySegments.length - 1];
  }

  function getLegendaryRate(total) {
    return getLegendarySegment(total).rate;
  }

  function getLegendaryIntervalLabel(total) {
    const segment = getLegendarySegment(total);
    return `${Math.round(segment.rate * 100)}%（${segment.label}）`;
  }

  function nextUnlockThreshold() {
    return Math.round(CONFIG.unlock.baseThreshold * Math.pow(CONFIG.unlock.growth, state.upgrades));
  }

  function getCollectionCounts() {
    return {
      ingredients: state.discoveredIngredients.size,
      dishes: state.discoveredDishes.size,
      total: state.discoveredIngredients.size + state.discoveredDishes.size,
      ingredientTotal: CONFIG.ingredients.length,
      dishTotal: CONFIG.recipes.length,
      allTotal: CONFIG.ingredients.length + CONFIG.recipes.length
    };
  }

  function markFirstAchieved(kind, id) {
    const key = `${kind}:${id}`;
    if (!state.firstAchieved[key]) {
      state.firstAchieved[key] = Date.now();
    }
  }

  /* =========================================================
     抽卡
     ========================================================= */
  function getUnlockedIngredients() {
    return CONFIG.ingredients.filter((ingredient) => state.unlockedIngredients.has(ingredient.id));
  }


  function createCard(ingredient, drawIndex) {
    return {
      uid: `card-${++uidCounter}`,
      id: ingredient.id,
      name: ingredient.name,
      color: ingredient.color,
      colorHex: getColor(ingredient).hex,
      colorDeep: getColor(ingredient).deep,
      colorSoft: getColor(ingredient).soft,
      rarity: ingredient.rarity,
      icon: ingredient.icon || ingredient.id,
      special: ingredient.special || null,
      drawIndex,
      isNew: false,
      drawEffectPlayed: false
    };
  }

  function drawCards() {
    const cards = [];
    const newSeen = new Set();
    const pendingNew = [];
    const pool=getUnlockedIngredients();
    const rolls=rollHand(pool,state.drawCount,getLegendaryRate(state.totalScore),Math.random,menus[plan].ids);
    // Give newly unlocked ingredients a tasting slot, even before normal legendary drops start.
    const debut=unlockQueue.find(i=>state.unlockedIngredients.has(i.id)&&!state.discoveredIngredients.has(i.id));
    if(debut&&!rolls.includes(debut))rolls[Math.floor(Math.random()*rolls.length)]=debut;
    if(!state.cooks&&!state.totalScore&&state.drawCount===5){
      rolls.splice(0,5,...["egg","tomato","egg","scallion","egg"].map(getIngredient));
    }

    for (let i = 0; i < state.drawCount; i += 1) {
      const ingredient = rolls[i];
      if (!ingredient) break;
      const card = createCard(ingredient, i);

      if (!state.discoveredIngredients.has(ingredient.id) && !newSeen.has(ingredient.id)) {
        newSeen.add(ingredient.id);
        card.isNew = true;
        pendingNew.push(ingredient);
      }

      cards.push(card);
    }

    state.pendingNewIngredients = pendingNew;
    return cards;
  }

  /* =========================================================
     本地存储
     ========================================================= */
  function storageKey(name) {
    return CONFIG.storagePrefix + name;
  }

  const STORAGE_KEYS = {
    totalScore: storageKey("totalScore"),
    roundScore: storageKey("roundScore"),
    unlocked: storageKey("unlockedIngredients"),
    drawCount: storageKey("drawCount"),
    upgrades: storageKey("upgrades"),
    dishBonuses: storageKey("dishBonuses"),
    discoveredIngredients: storageKey("discoveredIngredients"),
    discoveredDishes: storageKey("discoveredDishes"),
    firstAchieved: storageKey("firstAchieved"),
    drawsSinceUpgrade: storageKey("drawsSinceUpgrade")
  };

  function readRaw(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function readJson(key, fallback) {
    const raw = readRaw(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function loadGame() {
    log=readJson(prefix+"journal",null)||emptyLog();
    const validIngredientIds = new Set(CONFIG.ingredients.map((ingredient) => ingredient.id));
    const validRecipeIds = new Set(CONFIG.recipes.map((recipe) => recipe.id));

    const savedTotal = Number(readRaw(STORAGE_KEYS.totalScore));
    state.totalScore = Number.isFinite(savedTotal) && savedTotal >= 0 ? Math.round(savedTotal) : 0;
    state.displayTotal = state.totalScore;

    const savedRound = Number(readRaw(STORAGE_KEYS.roundScore));
    state.roundScore = Number.isFinite(savedRound) && savedRound >= 0 ? Math.round(savedRound) : 0;
    state.displayRound = state.roundScore;

    const unlocked = new Set(initialUnlockedIds);
    const savedUnlocked = readJson(STORAGE_KEYS.unlocked, []);
    if (Array.isArray(savedUnlocked)) {
      savedUnlocked.forEach((id) => {
        if (validIngredientIds.has(id)) unlocked.add(id);
      });
    }
    state.unlockedIngredients = unlocked;

    const savedDrawCount = Number(readRaw(STORAGE_KEYS.drawCount));
    state.drawCount = Number.isFinite(savedDrawCount)
      ? clamp(Math.round(savedDrawCount), CONFIG.initialDrawCount, CONFIG.maxDrawCount)
      : CONFIG.initialDrawCount;

    const savedUpgrades = Number(readRaw(STORAGE_KEYS.upgrades));
    state.upgrades = Number.isFinite(savedUpgrades) && savedUpgrades >= 0 ? Math.round(savedUpgrades) : 0;

    // Apply only missing rewards on saves from the eight-card edition.
    const earned=key=>CONFIG.unlock[key].filter(n=>n<=state.upgrades).length;
    state.drawCount=Math.max(state.drawCount,CONFIG.initialDrawCount+earned("drawOrdinals"));
    for(const ingredient of unlockQueue){
      if(unlocked.size>=initialUnlockedIds.length+earned("ingredientOrdinals"))break;
      unlocked.add(ingredient.id);
    }
    state.cooks=Math.max(0,Math.floor(Number(readRaw(CONFIG.storagePrefix+"cooks"))||0));
    state.record=clamp(Number(readRaw(CONFIG.storagePrefix+"record"))||0,0,20);
    const savedBonuses = readJson(STORAGE_KEYS.dishBonuses, {});
    state.dishBonuses = {};
    if (savedBonuses && typeof savedBonuses === "object" && !Array.isArray(savedBonuses)) {
      Object.keys(savedBonuses).forEach((id) => {
        const value = Number(savedBonuses[id]);
        if (validRecipeIds.has(id) && Number.isFinite(value) && value > 0) {
          state.dishBonuses[id] = round2(value);
        }
      });
    }

    const savedIngredients = readJson(STORAGE_KEYS.discoveredIngredients, []);
    const discoveredIngredients = new Set(initialUnlockedIds);
    if (Array.isArray(savedIngredients)) {
      savedIngredients.forEach((id) => {
        if (validIngredientIds.has(id)) discoveredIngredients.add(id);
      });
    }
    state.discoveredIngredients = discoveredIngredients;

    const savedDishes = readJson(STORAGE_KEYS.discoveredDishes, []);
    state.discoveredDishes = new Set(
      Array.isArray(savedDishes) ? savedDishes.filter((id) => validRecipeIds.has(id)) : []
    );

    const savedFirst = readJson(STORAGE_KEYS.firstAchieved, {});
    state.firstAchieved = {};
    if (savedFirst && typeof savedFirst === "object" && !Array.isArray(savedFirst)) {
      Object.keys(savedFirst).forEach((key) => {
        const value = Number(savedFirst[key]);
        if (!Number.isFinite(value) || value < 0) return;
        if (key.startsWith("ingredient:") && validIngredientIds.has(key.slice(11))) {
          state.firstAchieved[key] = value;
        } else if (key.startsWith("dish:") && validRecipeIds.has(key.slice(5))) {
          state.firstAchieved[key] = value;
        }
      });
    }
    state.discoveredIngredients.forEach((id) => {
      const key = `ingredient:${id}`;
      if (state.firstAchieved[key] === undefined) state.firstAchieved[key] = 0;
    });

    const savedPity = Number(readRaw(STORAGE_KEYS.drawsSinceUpgrade));
    state.drawsSinceUpgrade = Number.isFinite(savedPity) && savedPity >= 0 ? Math.round(savedPity) : 0;

    state.speedMultiplier = state.fastForward ? CONFIG.fastForward.multiplier : 1;
  }

  function saveGame() {
    try {
      localStorage.setItem(prefix+"journal",JSON.stringify(log));
      localStorage.setItem(CONFIG.storagePrefix+"cooks",String(state.cooks));
      localStorage.setItem(CONFIG.storagePrefix+"record",String(state.record));
      localStorage.setItem(STORAGE_KEYS.totalScore, String(Math.round(state.totalScore)));
      localStorage.setItem(STORAGE_KEYS.roundScore, String(Math.round(state.roundScore)));
      localStorage.setItem(STORAGE_KEYS.unlocked, JSON.stringify(Array.from(state.unlockedIngredients)));
      localStorage.setItem(STORAGE_KEYS.drawCount, String(state.drawCount));
      localStorage.setItem(STORAGE_KEYS.upgrades, String(state.upgrades));
      localStorage.setItem(STORAGE_KEYS.dishBonuses, JSON.stringify(state.dishBonuses));
      localStorage.setItem(STORAGE_KEYS.discoveredIngredients, JSON.stringify(Array.from(state.discoveredIngredients)));
      localStorage.setItem(STORAGE_KEYS.discoveredDishes, JSON.stringify(Array.from(state.discoveredDishes)));
      localStorage.setItem(STORAGE_KEYS.firstAchieved, JSON.stringify(state.firstAchieved));
      localStorage.setItem(STORAGE_KEYS.drawsSinceUpgrade, String(state.drawsSinceUpgrade));
    } catch (error) {
      ui("storageNotice").hidden=false;
    }
  }

  function resetGame() {
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(CONFIG.storagePrefix))
        .forEach((key) => localStorage.removeItem(key));
    } catch (error) {
      // 存储不可用时仍然允许重新开始
    }
    window.location.reload();
  }

  /* =========================================================
     音效：Web Audio
     ========================================================= */
  const AudioFX = {
    enabled: CONFIG.audio.enabledByDefault,
    ctx: null,
    master: null,

    init() {
      if (!this.enabled) return;
      try {
        if (!this.ctx) {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return;
          this.ctx = new AudioContextClass();
          this.master = this.ctx.createGain();
          this.master.gain.value = CONFIG.audio.masterVolume;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === "suspended") this.ctx.resume();
      } catch (error) {
        this.ctx = null;
        this.master = null;
      }
    },

    unlock() {
      this.init();
    },

    tone(startFreq, duration, options = {}) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || !this.master) return;

      const {
        delay = 0,
        type = "square",
        volume = 0.6,
        endFreq = null,
        attack = 0.008
      } = options;

      const ctx = this.ctx;
      const startAt = ctx.currentTime + delay;
      const endAt = startAt + duration;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(startFreq, startAt);
      if (endFreq) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), endAt);
      }

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume), startAt + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, endAt);

      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(startAt);
      oscillator.stop(endAt + 0.04);
    },

    noise(options = {}) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx || !this.master) return;

      const {
        delay = 0,
        durationMs = 220,
        volume = 0.03
      } = options;

      const ctx = this.ctx;
      const seconds = Math.max(0.01, durationMs / 1000);
      const samples = Math.max(1, Math.floor(ctx.sampleRate * seconds));
      const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < samples; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }

      const source = ctx.createBufferSource();
      const highpass = ctx.createBiquadFilter();
      const lowpass = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const startAt = ctx.currentTime + delay;

      source.buffer = buffer;
      highpass.type = "highpass";
      highpass.frequency.value = 800;
      lowpass.type = "lowpass";
      lowpass.frequency.value = 5200;
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, volume), startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + seconds);

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.master);
      source.start(startAt);
      source.stop(startAt + seconds + 0.02);
    },

    card() {
      const scale = CONFIG.audio.cardVolumeScale;
      this.tone(165, 0.085, { type: "square", volume: 0.58 * scale, endFreq: 105 });
      this.tone(78, 0.075, { type: "triangle", volume: 0.35 * scale });
    },

    cardRare() {
      this.tone(392, 0.09, { type: "square", volume: CONFIG.audio.rareCardVolume, endFreq: 523.25 });
      this.tone(659.25, 0.14, {
        delay: 0.075,
        type: "triangle",
        volume: CONFIG.audio.rareCardVolume * 0.9,
        endFreq: 987.77
      });
    },

    cardLegendary() {
      this.tone(110, 0.18, { type: "sawtooth", volume: CONFIG.audio.legendaryCardVolume, endFreq: 220 });
      [523.25, 783.99, 1046.5, 1567.98].forEach((freq, index) => {
        this.tone(freq, 0.16, {
          delay: 0.03 + index * 0.055,
          type: "triangle",
          volume: CONFIG.audio.legendaryCardVolume * 0.8,
          endFreq: freq * 1.01
        });
      });
      this.tone(2093, 0.22, {
        delay: 0.28,
        type: "sine",
        volume: CONFIG.audio.legendaryCardVolume * 0.72
      });
    },

    newPop() {
      this.tone(880, 0.07, { type: "square", volume: CONFIG.audio.newPopVolume });
      this.tone(1318.51, 0.1, {
        delay: 0.06,
        type: "triangle",
        volume: CONFIG.audio.newPopVolume * 0.85
      });
    },

    reveal() {
      this.tone(392, 0.085, { type: "square", volume: CONFIG.audio.revealVolume });
      this.tone(784, 0.16, {
        delay: 0.085,
        type: "square",
        volume: CONFIG.audio.revealVolume,
        endFreq: 987.77
      });
    },

    rareDish() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((freq, index) => {
        this.tone(freq, 0.16, {
          delay: index * 0.065,
          type: "triangle",
          volume: CONFIG.audio.rareDishVolume * 0.78
        });
      });
      this.tone(261.63, 0.35, {
        delay: 0.03,
        type: "sawtooth",
        volume: CONFIG.audio.rareDishVolume * 0.38,
        endFreq: 523.25
      });
      this.tone(2093, 0.24, {
        delay: 0.4,
        type: "sine",
        volume: CONFIG.audio.rareDishVolume * 0.5
      });
    },

    steam() {
      this.noise({
        durationMs: CONFIG.audio.steamNoiseDurationMs,
        volume: CONFIG.audio.steamNoiseVolume
      });
    }
  };

  function vibratePulse() {
    if (!CONFIG.hapticsEnabled) return;
    if (typeof navigator.vibrate !== "function") return;
    try {
      navigator.vibrate(30);
    } catch (error) {
      // 忽略不支持或省电模式下的失败
    }
  }

  /* =========================================================
     匹配算法
     ========================================================= */
  function buildRecipeEvaluationTable() {
    return CONFIG.recipes.map((recipe) => ({
      ...recipe,
      permanentBonus: state.dishBonuses[recipe.id] || 0
    }));
  }


  function makeDish(recipe, usedCards, mask, options, context) {
    const wildcard = Boolean(options.wildcard);
    const isFallback = Boolean(options.isFallback);
    let multiplier = recipe.multiplier * (1 + (recipe.permanentBonus || 0));
    if (wildcard) multiplier *= CONFIG.truffleWildcardMultiplier;
    if (context.hasSecretSauce) multiplier *= CONFIG.secretSauceMultiplier;
    multiplier = Math.max(0.1, round2(multiplier));

    return {
      name: recipe.name,
      rarity: recipe.rarity,
      baseScore: recipe.baseScore,
      multiplier,
      usedCards,
      isRare: Boolean(recipe.isRare),
      isNew: !state.discoveredDishes.has(recipe.id),
      recipe,
      score: Math.round(recipe.baseScore * multiplier),
      mask,
      wildcard,
      isFallback
    };
  }

  // Reserve streaks first. Search only feasible dishes, with a bounded beam for large hands.
  function matchBestDishes(cards,table=buildRecipeEvaluationTable()){
    const context={hasSecretSauce:cards.some(c=>c.id==="secret_sauce")};
    const dishes=[], buckets=new Map(), candidates=[];
    const indices=cards.map((c,i)=>i);
    const maskOf=ids=>ids.reduce((m,i)=>m|(1<<i),0);
    function make(r,ids,options={}){
      return makeDish(r,ids.map(i=>cards[i]),maskOf(ids),options,context);
    }
    for(const i of indices){
      const id=cards[i].id;
      if(!buckets.has(id)) buckets.set(id,[]);
      buckets.get(id).push(i);
    }
    let reserved=0;
    for(const [id,ids] of buckets){
      const n=ids.length;
      if(n<3)continue;
      const r=table.find(r=>r.combo===Math.min(5,n)&&r.ingredient===id);
      if(!r)continue;
      const tier=n>=10?"myth":n>=7?"legend":r.tier;
      const multiplier=n>=10?100+(n-10)*10:n>=7?35+(n-7)*7:n===6?21:n===4?7:r.multiplier;
      const name=r.name;
      dishes.push(make({...r,name,tier,multiplier,accent:CONFIG.dishTiers[tier].color,streak:n},ids));
      reserved|=maskOf(ids);
    }
    const free=indices.filter(i=>!(reserved&(1<<i)));
    const counts={};
    for(const i of free){
      const c=cards[i],group="@"+getIngredient(c.id)?.group;
      for(const k of [c.id,group]) (counts[k]??=[]).push(i);
    }
    for(const r of table){
      if(r.combo||r.gift||r.fallback)continue;
      const parts=r.parts;
      if(!parts?.length)continue;
      let deficit=0;
      for(const [k,n] of parts)deficit+=Math.max(0,n-(counts[k]?.length||0));
      const canWild=counts.truffle && !r.requirements?.truffle && parts.every(([k])=>!k.startsWith("@"));
      if(deficit>(canWild?1:0))continue;
      const ordered=parts.slice().sort(([a],[b])=>Number(a.startsWith("@"))-Number(b.startsWith("@")));
      const seen=new Set();
      // Alternative allocations leave interchangeable ingredients available for other dishes.
      for(let offset=0;offset<4;offset++){
        const used=[];let wild=false,valid=true;
        for(const [key,num] of ordered){
          const options=(counts[key]||[]).filter(i=>!used.includes(i));
          for(let j=0;j<num;j++){
            if(j<options.length) used.push(options[(j+offset)%options.length]);
            else if(canWild&&!wild){used.push(counts.truffle[0]);wild=true}
            else valid=false;
          }
        }
        if(!valid)break;
        const mask=maskOf(used);
        if(!seen.has(mask)){seen.add(mask);candidates.push(make(r,used,{wildcard:wild}))}
      }
    }
    candidates.sort((a,b)=>b.score-a.score);
    let beam=[{mask:0,score:0,chosen:[]}];
    for(const dish of candidates){
      const next=new Map(beam.map(x=>[x.mask,x]));
      for(const x of beam){
        if(x.mask&dish.mask)continue;
        const mask=x.mask|dish.mask, score=x.score+dish.score;
        if((next.get(mask)?.score??-1)<score) next.set(mask,{mask,score,chosen:[...x.chosen,dish]});
      }
      beam=[...next.values()].sort((a,b)=>b.score-a.score).slice(0,64);
    }
    dishes.push(...beam[0].chosen);
    if(!dishes.length){
      const r=table.find(x=>x.matchType==="anyFive");
      if(r&&free.length>=5)dishes.push(make(r,free.slice(0,5),{isFallback:true}));
    }
    dishes.sort((a,b)=>b.score-a.score);
    return {dishes,totalScore:dishes.reduce((s,d)=>s+d.score,0),secretSauce:context.hasSecretSauce};
  }
  function syncCssTiming() {
    const root = document.documentElement.style;
    root.setProperty("--pop-dur", t(CONFIG.timing.popMs) + "ms");
    root.setProperty("--pop-scale", "1.1");
    root.setProperty("--pop-lift", "16px");
    root.setProperty("--pop-ease", CONFIG.timing.popEase);
    root.setProperty("--fly-dur", t(CONFIG.timing.flyMs) + "ms");
    root.setProperty("--fly-ease", CONFIG.timing.flyEase);
    root.setProperty("--lid-dur", t(CONFIG.timing.lidCloseMs) + "ms");
    root.setProperty("--shake-dur", t(CONFIG.timing.shakeMs) + "ms");
    root.setProperty("--particle-dur", t(CONFIG.particles.dishDurationMs) + "ms");
    root.setProperty("--steam-dur", t(CONFIG.particles.steamDurationMs) + "ms");
    root.setProperty("--dish-in-dur", t(CONFIG.timing.dishInMs) + "ms");
    root.setProperty("--rare-dish-in-dur", t(CONFIG.timing.rareDishInMs) + "ms");
    root.setProperty("--draw-in-dur", t(CONFIG.draw.cardInMs) + "ms");
    root.setProperty("--flash-dur", t(CONFIG.timing.flashMs) + "ms");
    root.setProperty("--rarity-flash-dur", t(CONFIG.timing.rarityFlashMs) + "ms");
    root.setProperty("--pot-icon-dur", t(CONFIG.timing.potIconInMs) + "ms");
    root.setProperty("--hand-clear-dur", t(CONFIG.timing.handClearMs) + "ms");
    root.setProperty("--badge-pulse-dur", t(CONFIG.timing.badgePulseMs) + "ms");
    root.setProperty("--fire-blink-dur", t(CONFIG.timing.fireBlinkMs) + "ms");
    root.setProperty("--pot-fire-dur", t(CONFIG.timing.potFireMs) + "ms");
  }

  /* =========================================================
     HUD / 图鉴
     ========================================================= */
  function updateTotalHud() {
    const value = Math.round(state.displayTotal);
    dom.totalScore.style.fontSize=value>=100000? "clamp(17px,min(5dvh,"+Math.min(9,56/String(value).length)+"vw),"+Math.floor(235/String(value).length)+"px)" : "";
    dom.totalScore.textContent = formatInt(value);
    const hot = value >= CONFIG.scoreFireThreshold;
    dom.totalScore.classList.toggle("is-gold", hot);
    dom.scoreFire.hidden = !hot;
  }

  function updateRoundHud() {
    dom.roundScore.textContent = "+" + Math.round(state.displayRound);
  }

  function updateStatsHud() {
    dom.ingredientStat.textContent = `${state.unlockedIngredients.size}/${CONFIG.ingredients.length}`;
    dom.drawStat.textContent = String(state.drawCount);
  }

  function updateCollectionHud() {
    const counts = getCollectionCounts();
    dom.collectionProgress.textContent = `${counts.total}/${counts.allTotal}`;
    dom.collectionBtn.setAttribute("aria-label", `打开图鉴，已收集 ${counts.total}/${counts.allTotal}`);
    dom.codexTotal.textContent = `${counts.total}/${counts.allTotal}`;
    dom.codexIngredientCount.textContent = `${counts.ingredients}/${counts.ingredientTotal}`;
    dom.codexDishCount.textContent = `${counts.dishes}/${counts.dishTotal}`;
  }

  function updateHud() {
    refreshKitchen();
    updateTotalHud();
    updateRoundHud();
    updateStatsHud();
    updateCollectionHud();
    if (state.debugVisible) renderDebug();
  }

  function updateDrawButton() {
    refreshKitchen();
    const actionable = (state.phase === "ready" || state.phase === "drawn") && !state.locked;
    dom.drawBtn.disabled = !actionable;
    dom.collectionBtn.disabled = !actionable;

    if (state.phase === "drawing") {
      dom.drawLabel.textContent = "抽取中";
      dom.drawSub.textContent = "食材弹出";
    } else if (state.phase === "drawn") {
      dom.drawLabel.textContent = "出锅";
      dom.drawSub.textContent = "点击揭晓";
    } else if (state.phase === "showcase") {
      dom.drawLabel.textContent = "查看中";
      dom.drawSub.textContent = "确认收录";
    } else if (state.phase === "cooking") {
      dom.drawLabel.textContent = "烹饪中";
      dom.drawSub.textContent = "食材入锅";
    } else if (state.phase === "revealing") {
      dom.drawLabel.textContent = "揭晓中";
      dom.drawSub.textContent = "菜肴出锅";
    } else if (state.phase === "scoring") {
      dom.drawLabel.textContent = "结算中";
      dom.drawSub.textContent = "分数滚动";
    } else {
      dom.drawLabel.textContent = "抽卡";
      dom.drawSub.textContent = "长按连抽";
    }

    const canSkip = ["drawing", "cooking", "revealing", "scoring"].includes(state.phase);
    dom.skipBtn.hidden = !canSkip;
    dom.skipBtn.disabled = !canSkip || state.skipCurrent;
    dom.skipBtn.textContent = state.skipCurrent ? "跳过中" : "跳过";
  }

  function setPhase(phase) {
    state.phase = phase;
    updateDrawButton();
  }

  function syncSoundButton() {
    dom.soundToggle.textContent = AudioFX.enabled ? "♪" : "×";
    dom.soundToggle.classList.toggle("is-muted", !AudioFX.enabled);
    dom.soundToggle.setAttribute("aria-pressed", AudioFX.enabled ? "true" : "false");
    dom.soundToggle.setAttribute("aria-label", AudioFX.enabled ? "关闭音效" : "开启音效");
  }

  function syncFastButton() {
    dom.fastBtn.classList.toggle("is-on", state.fastForward);
    dom.fastBtn.setAttribute("aria-pressed", state.fastForward ? "true" : "false");
    dom.fastLabel.textContent = state.fastForward ? "×0.3" : "×1";
  }

  function setFastForward(enabled) {
    state.fastForward = enabled;
    state.speedMultiplier = enabled ? CONFIG.fastForward.multiplier : 1;
    syncCssTiming();
    syncFastButton();
  }

  function setPotStatus(text) {
    dom.potStatus.textContent = text;
  }

  function showUnlockToast(text) {
    window.clearTimeout(unlockToastTimer);
    dom.unlockToast.textContent = text;
    dom.unlockToast.classList.remove("is-visible");
    void dom.unlockToast.offsetWidth;
    dom.unlockToast.classList.add("is-visible");
    unlockToastTimer = window.setTimeout(() => {
      dom.unlockToast.classList.remove("is-visible");
    }, CONFIG.unlock.toastMs);
  }

  /* =========================================================
     图鉴渲染与交互
     ========================================================= */
  function makeCodexIngredientCard(ingredient) {
    const isDiscovered = state.discoveredIngredients.has(ingredient.id);
    const rarity = CONFIG.rarity[ingredient.rarity];
    if (!isDiscovered) {
      const unlockedHint = state.unlockedIngredients.has(ingredient.id) ? "待首次抽到" : "未发现";
      return `<div class="codex-card is-locked rarity-${ingredient.rarity}">
        <span class="codex-icon-wrap shadowFood"><span class="food-icon icon-${ingredient.icon || ingredient.id}"></span></span>
        <b>???</b>
        <small class="codex-meta">${unlockedHint}</small>
        <em class="codex-time">—</em>
      </div>`;
    }
    const specialHtml = ingredient.special
      ? `<span class="codex-special">${ingredient.special.description}</span>`
      : "";
    return `<div class="codex-card rarity-${ingredient.rarity}">
      <span class="codex-icon-wrap"><span class="food-icon codex-ing-icon icon-${ingredient.icon || ingredient.id}"></span></span>
      <b>${ingredient.name}</b>
      <small class="codex-meta">${rarity.name} · ${groupLabels[ingredient.group]||CONFIG.colors[ingredient.color].name}</small>
      ${specialHtml}
      <em class="codex-time">${formatTime(state.firstAchieved[`ingredient:${ingredient.id}`])}</em>
    </div>`;
  }

  function dishArtHtml(recipe,extraClass=""){
    const k=recipe.plate;
    const style=`--dish-accent:${recipe.accent};background-position:${k%4*100/3}% ${Math.floor(k%16/4)*100/3}%`;
    return `<div class="dish-art plate sheet${Math.floor(k/16)} quality-${recipe.tier} ${extraClass}" style="${style}"></div>`;
  }

  function recipeNotes(recipe) {
    if(recipe.gift)return "累计烹饪 "+recipe.gift+" 锅";
    if(!recipe.requirements)return "任意五份食材";
    return Object.entries(recipe.requirements).map(([id,n])=>(groupLabels[id.slice(1)]||getIngredient(id).name)+(n>1?"×"+n:"")).join("·");
  }

  function makeCodexDishCard(recipe) {
    const isDiscovered = state.discoveredDishes.has(recipe.id);
    const tier = CONFIG.dishTiers[recipe.tier] || CONFIG.dishTiers.base;
    if (!isDiscovered) {
      return `<div class="codex-card is-locked tier-${recipe.tier}">
        <span class="codex-icon-wrap shadowFood">${dishArtHtml(recipe)}</span>
        <b>???</b>
        <small class="codex-meta">${tasteTag(recipe)} · ${tier.name} · 未发现</small>
        <small class="formula">${recipeNotes(recipe)}</small>
      </div>`;
    }
    return `<div data-detail="${recipe.id}" style="--dish-accent:${recipe.accent}" tabindex="0" role="button" aria-label="查看${recipe.name}大图" class="codex-card is-dish tier-${recipe.tier}${recipe.isRare ? " is-rare" : ""}">
      <div class="codex-icon-wrap">${dishArtHtml(recipe, "codex-dish-art")}</div>
      <b>${recipe.name}</b><small class="formula">${recipeNotes(recipe)}</small>
      <small class="codex-meta">${tasteTag(recipe)} · ${tier.name}${recipe.gift?"":" · ×"+formatMultiplier(recipe.multiplier * (1 + (state.dishBonuses[recipe.id] || 0)))}</small>
      <em class="codex-time">${formatTime(state.firstAchieved[`dish:${recipe.id}`])}</em>
    </div>`;
  }

  function renderCodex() {
    ui("dishFilter").hidden=state.codexTab!=="dishes";
    updateCollectionHud();
    dom.codexIngredientTab.classList.toggle("is-active", state.codexTab === "ingredients");
    dom.codexDishTab.classList.toggle("is-active", state.codexTab === "dishes");
    dom.codexIngredientTab.setAttribute("aria-selected", state.codexTab === "ingredients" ? "true" : "false");
    dom.codexDishTab.setAttribute("aria-selected", state.codexTab === "dishes" ? "true" : "false");

    if (state.codexTab === "ingredients") {
      const order = { common: 0, rare: 1, legendary: 2 };
      const ingredients = CONFIG.ingredients.slice().sort((a, b) => {
        const rarityDelta = order[a.rarity] - order[b.rarity];
        if (rarityDelta !== 0) return rarityDelta;
        return CONFIG.ingredients.indexOf(a) - CONFIG.ingredients.indexOf(b);
      });
      dom.codexBody.innerHTML = `<div class="codex-grid">${ingredients.map(makeCodexIngredientCard).join("")}</div>`;
    } else {
      const order = { base: 0, advanced: 1, rare: 2, epic:3, legend:4, myth:5, fallback:6,gift:7 };
      const recipes = CONFIG.recipes.filter(r=>{
        const f=ui("dishFilter").value;
        return f==="all" || (f==="combo"?r.combo:f==="found"?state.discoveredDishes.has(r.id):!r.combo&&r.tier===f);
      }).sort((a, b) => {
        if(ui("dishFilter").value==="combo")return 0;
        const tierDelta = order[a.tier] - order[b.tier];
        if (tierDelta !== 0) return tierDelta;
        return CONFIG.recipes.indexOf(a) - CONFIG.recipes.indexOf(b);
      });
      dom.codexBody.innerHTML = `<div class="codex-grid is-dishes ${ui("dishFilter").value==="combo"?"families":""}">${recipes.map(makeCodexDishCard).join("")||"出锅后，确认收录第一道菜吧"}</div>`;
    }
    dom.codexBody.scrollTop = 0;
  }

  function openCodex() {
    clearHold();
    state.codexOpen = true;
    state.codexTab = state.codexTab || "ingredients";
    dom.codexOverlay.hidden = false;
    ui("lobby").inert=true;
    renderCodex();
    dom.codexClose.focus({ preventScroll: true });
  }

  function closeCodex() {
    state.codexOpen = false;
    ui("lobby").inert=false;
    dom.codexOverlay.hidden = true;
    (ui("lobby").hidden ? dom.collectionBtn : ui("browse")).focus({ preventScroll: true });
  }

  /* =========================================================
     调试面板
     ========================================================= */
  function renderDebug() {
    const counts = getCollectionCounts();
    dom.dbgTotal.textContent = String(Math.round(state.totalScore));
    dom.dbgRound.textContent = String(Math.round(state.roundScore));
    dom.dbgUnlocks.textContent = String(state.upgrades);
    dom.dbgThreshold.textContent = String(nextUnlockThreshold());
    dom.dbgUnlocked.textContent = `${state.unlockedIngredients.size} / ${CONFIG.ingredients.length}`;
    dom.dbgDraw.textContent = String(state.drawCount);
    dom.dbgCodex.textContent = `${counts.total} / ${counts.allTotal}`;
    dom.dbgLegendary.textContent = getLegendaryIntervalLabel(state.totalScore);
  }

  function setDebugVisible(visible) {
    state.debugVisible = visible;
    dom.debugPanel.hidden = !visible;
    if (visible) renderDebug();
  }

  /* =========================================================
     通用反馈
     ========================================================= */
  function triggerShake() {
    window.clearTimeout(shakeTimer);
    dom.game.classList.remove("is-shaking");
    void dom.game.offsetWidth;
    dom.game.classList.add("is-shaking");
    shakeTimer = window.setTimeout(() => {
      dom.game.classList.remove("is-shaking");
    }, t(CONFIG.timing.shakeMs) + 20);
  }

  function triggerHitStop(durationMs = CONFIG.timing.hitStopMs) {
    window.clearTimeout(hitstopTimer);
    dom.game.classList.add("is-hitstop");
    hitstopTimer = window.setTimeout(() => {
      dom.game.classList.remove("is-hitstop");
    }, t(durationMs));
  }

  function flashScreen() {
    window.clearTimeout(flashTimer);
    dom.screenFlash.classList.remove("is-flashing");
    void dom.screenFlash.offsetWidth;
    dom.screenFlash.classList.add("is-flashing");
    flashTimer = window.setTimeout(() => {
      dom.screenFlash.classList.remove("is-flashing");
    }, t(CONFIG.timing.flashMs) + 40);
  }

  function showRarityFlash(type) {
    window.clearTimeout(rarityFlashTimer);
    dom.rarityFlash.className = "rarity-flash";
    if (type === "gold") dom.rarityFlash.classList.add("is-gold");
    if (type === "purple") dom.rarityFlash.classList.add("is-purple");
    void dom.rarityFlash.offsetWidth;
    dom.rarityFlash.classList.add("is-active");
    rarityFlashTimer = window.setTimeout(() => {
      dom.rarityFlash.classList.remove("is-active");
    }, t(CONFIG.timing.rarityFlashMs) + 80);
  }

  function spawnPotParticles(colors, minCount, maxCount) {
    const mouth = document.querySelector(".pot-mouth");
    if (!mouth) return;
    const mouthRect = mouth.getBoundingClientRect();
    const zoneRect = dom.potZone.getBoundingClientRect();
    const originX = mouthRect.left + mouthRect.width / 2 - zoneRect.left;
    const originY = mouthRect.top + mouthRect.height / 2 - zoneRect.top;
    const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));

    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("span");
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const distance = 36 + Math.random() * 72;
      particle.className = "combo-particle";
      particle.style.left = originX + "px";
      particle.style.top = originY + "px";
      particle.style.width = CONFIG.particles.dishSizePx + "px";
      particle.style.height = CONFIG.particles.dishSizePx + "px";
      particle.style.setProperty("--particle-dx", (Math.cos(angle) * distance).toFixed(1) + "px");
      particle.style.setProperty("--particle-dy", (Math.sin(angle) * distance - 14).toFixed(1) + "px");
      particle.style.setProperty("--particle-rot", Math.round(Math.random() * 180 - 90) + "deg");
      particle.style.setProperty("--particle-color", colors[i % colors.length]);
      dom.particleLayer.appendChild(particle);
      window.setTimeout(() => particle.remove(), t(CONFIG.particles.dishDurationMs) + 70);
    }
  }

  function spawnDishParticles(row, accent, minCount = CONFIG.particles.dishMinCount, maxCount = CONFIG.particles.dishMaxCount) {
    const rowRect = row.getBoundingClientRect();
    const zoneRect = dom.potZone.getBoundingClientRect();
    const originX = rowRect.left + rowRect.width * 0.5 - zoneRect.left;
    const originY = rowRect.top + Math.min(rowRect.height * 0.5, 48) - zoneRect.top;
    const colors = [accent || "#ffd84d", "#ffd84d", "#ff923f", "#ffe9be", "#ff5c69"];
    const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));

    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("span");
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const distance = 26 + Math.random() * 58;
      particle.className = "combo-particle";
      particle.style.left = originX + "px";
      particle.style.top = originY + "px";
      particle.style.width = CONFIG.particles.dishSizePx + "px";
      particle.style.height = CONFIG.particles.dishSizePx + "px";
      particle.style.setProperty("--particle-dx", (Math.cos(angle) * distance).toFixed(1) + "px");
      particle.style.setProperty("--particle-dy", (Math.sin(angle) * distance - 8).toFixed(1) + "px");
      particle.style.setProperty("--particle-rot", Math.round(Math.random() * 180 - 90) + "deg");
      particle.style.setProperty("--particle-color", colors[i % colors.length]);
      dom.particleLayer.appendChild(particle);
      window.setTimeout(() => particle.remove(), t(CONFIG.particles.dishDurationMs) + 60);
    }
  }

  function spawnCardParticles(cardEl, colors, minCount, maxCount) {
    if (!cardEl) return;
    const cardRect = cardEl.getBoundingClientRect();
    const gameRect = dom.game.getBoundingClientRect();
    const originX = cardRect.left + cardRect.width / 2 - gameRect.left;
    const originY = cardRect.top + cardRect.height / 2 - gameRect.top;
    const count = minCount + Math.floor(Math.random() * (maxCount - minCount + 1));

    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("span");
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const distance = 22 + Math.random() * 46;
      particle.className = "combo-particle";
      particle.style.left = originX + "px";
      particle.style.top = originY + "px";
      particle.style.width = CONFIG.particles.dishSizePx + "px";
      particle.style.height = CONFIG.particles.dishSizePx + "px";
      particle.style.setProperty("--particle-dx", (Math.cos(angle) * distance).toFixed(1) + "px");
      particle.style.setProperty("--particle-dy", (Math.sin(angle) * distance).toFixed(1) + "px");
      particle.style.setProperty("--particle-rot", Math.round(Math.random() * 180 - 90) + "deg");
      particle.style.setProperty("--particle-color", colors[i % colors.length]);
      dom.drawParticleLayer.appendChild(particle);
      window.setTimeout(() => particle.remove(), t(CONFIG.particles.dishDurationMs) + 70);
    }
  }

  function spawnSteam() {
    const mouth = document.querySelector(".pot-mouth");
    if (!mouth) return;
    const mouthRect = mouth.getBoundingClientRect();
    const zoneRect = dom.potZone.getBoundingClientRect();
    const originX = mouthRect.left + mouthRect.width / 2 - zoneRect.left;
    const originY = mouthRect.top + mouthRect.height / 2 - zoneRect.top;
    const count = CONFIG.particles.steamMinCount +
      Math.floor(Math.random() * (CONFIG.particles.steamMaxCount - CONFIG.particles.steamMinCount + 1));
    const colors = [
      "rgba(255, 230, 190, 0.56)",
      "rgba(230, 244, 255, 0.48)",
      "rgba(255, 200, 140, 0.4)"
    ];

    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("span");
      const spreadX = (Math.random() - 0.5) * mouthRect.width * 0.8;
      const riseY = -(30 + Math.random() * 76);
      const driftX = spreadX * (0.6 + Math.random() * 0.6);
      const size = 4 + Math.floor(Math.random() * 5);
      particle.className = "steam-particle";
      particle.style.left = originX + "px";
      particle.style.top = originY + "px";
      particle.style.setProperty("--steam-size", size + "px");
      particle.style.setProperty("--steam-dx", driftX.toFixed(1) + "px");
      particle.style.setProperty("--steam-dy", riseY.toFixed(1) + "px");
      particle.style.setProperty("--steam-opacity", (0.3 + Math.random() * 0.35).toFixed(2));
      particle.style.setProperty("--steam-color", colors[i % colors.length]);
      dom.steamLayer.appendChild(particle);
      window.setTimeout(() => particle.remove(), t(CONFIG.particles.steamDurationMs) + 80);
    }
  }

  function noteNewBadge() {
    state.newBadgesActive = true;
  }

  function clearNewBadges() {
    document.querySelectorAll(".new-marker").forEach((element) => {
      if (element.classList.contains("new-corner") || element.classList.contains("new-badge")) {
        element.remove();
      } else {
        element.classList.remove("new-marker");
      }
    });
    state.newBadgesActive = false;
  }

  /* =========================================================
     手牌 / 卡牌
     ========================================================= */
  function getHandRows(count) {
    const columns=count<=6?3:count<=12?4:5;
    return Array.from({length:Math.ceil(count/columns)},(_,i)=>Math.min(columns,count-i*columns));
  }

  function applyHandColumns(rows) {
    dom.handLayout.dataset.rows=rows.length;
    const columns = rows.length ? Math.max(...rows) : 1;
    dom.handLayout.style.setProperty("--hand-cols", String(columns));
  }

  function cardToneStyle(card) {
    return `--tone:${card.colorHex};--tone-deep:${card.colorDeep};--tone-soft:${card.colorSoft};`;
  }

  function cardMarkup(card) {
    const rarity = CONFIG.rarity[card.rarity];
    return (
      '<span class="card-art" aria-hidden="true">' +
        `<span class="card-icon food-icon icon-${card.icon}"></span>` +
      '</span>' +
      `<span class="card-name">${card.name}</span>` +
      `<span class="card-category card-rarity-${card.rarity}">${rarity.name}</span>` +
      (card.isNew ? '<span class="new-corner new-marker">NEW</span>' : "")
    );
  }

  function renderHand(cards, pending = false) {
    dom.handLayout.innerHTML = "";
    dom.handLayout.style.opacity = "";

    if (!cards.length) {
      renderEmptyHand("cleared");
      return;
    }

    const rows = getHandRows(cards.length);
    applyHandColumns(rows);
    let index = 0;

    rows.forEach((count) => {
      const line = document.createElement("div");
      line.className = "hand-line";

      for (let i = 0; i < count; i += 1) {
        const card = cards[index];
        const cardEl = document.createElement("div");
        cardEl.className = `hand-card rarity-${card.rarity}${pending ? " is-pending" : ""}`;
        cardEl.dataset.uid = card.uid;
        cardEl.dataset.food=card.id;
        cardEl.style.cssText = cardToneStyle(card);
        cardEl.innerHTML = cardMarkup(card);
        cardEl.setAttribute(
          "aria-label",
          `${card.name}，${CONFIG.rarity[card.rarity].name}${card.special ? "，" + card.special.name : ""}`
        );
        if (card.isNew) noteNewBadge();
        line.appendChild(cardEl);
        index += 1;
      }

      dom.handLayout.appendChild(line);
    });

    dom.handCount.textContent = `${pending ? 0 : cards.length} / ${state.drawCount}`;
  }

  function renderEmptyHand(mode = "idle") {
    dom.handLayout.innerHTML = "";
    const rows = getHandRows(state.drawCount);
    applyHandColumns(rows);
    const mark = mode === "cleared" ? "×" : "?";
    const caption = mode === "cleared" ? "已出" : "待抽";

    rows.forEach((count) => {
      const line = document.createElement("div");
      line.className = "hand-line";
      for (let i = 0; i < count; i += 1) {
        const slot = document.createElement("div");
        slot.className = "hand-slot";
        slot.setAttribute("aria-hidden", "true");
        slot.innerHTML = `<span class="slot-mark">${mark}</span><span class="slot-caption">${caption}</span>`;
        line.appendChild(slot);
      }
      dom.handLayout.appendChild(line);
    });

    dom.handCount.textContent = `0 / ${state.drawCount}`;
  }

  function getHandCardElement(card) {
    return dom.handLayout.querySelector(`.hand-card[data-uid="${card.uid}"]`);
  }

  function getDrawExtraDelay(card) {
    let extra = 0;
    if (card.rarity === "legendary") extra = Math.max(extra, CONFIG.draw.legendaryExtraMs);
    else if (card.rarity === "rare") extra = Math.max(extra, CONFIG.draw.rareExtraMs);
    if (card.isNew) extra = Math.max(extra, CONFIG.draw.newExtraMs);
    return extra;
  }

  function revealDrawnCard(card, cardEl, instant = false) {
    if (!cardEl) return;
    cardEl.classList.remove("is-pending");
    const same=[...dom.handLayout.querySelectorAll('[data-food="'+card.id+'"]:not(.is-pending)')];
    const n=same.length;
    card.streak=n;
    if(n>=3||getIngredient(card.id)?.rarity!=="common") cheerCat(n);
    if(n>=2){
      const stage=n>=10?10:n>=7?7:n>=5?5:n===4?4:n>=3?3:2;
      same.forEach(el=>{el.dataset.chain=stage;el.dataset.badge="×"+n});
      dom.handHint.textContent=card.name+" ×"+n+([2,4,6,9].includes(n)?" · 再来一张！":" 连击");
      if(!instant && [3,4,5,7,10].includes(n)){
        AudioFX.tone(300+n*100,.19,{type:"square",volume:.25});
        if(n>=5)showRarityFlash(n>=7?"gold":"purple");
        if(n>=7){
          const banner=document.createElement("div");
          banner.className="jackpot"+(n>=10?" rainbow":"");
          banner.textContent=card.name+" · "+(n===10?"十连至尊":"七连大奖");
          dom.game.append(banner);
          setTimeout(()=>banner.remove(),950);
        }
      }
    }
    if (instant) {
      card.drawEffectPlayed = true;
      return;
    }
    cardEl.classList.remove("is-drawn");
    void cardEl.offsetWidth;
    cardEl.classList.add("is-drawn");
    triggerDrawCardFeedback(card, cardEl);
  }

  async function runDrawAnimation(roundId) {
    const cards = state.currentHand;

    for (let i = 0; i < cards.length; i += 1) {
      if (roundId !== state.roundId || state.phase !== "drawing") return;

      if (state.skipCurrent) {
        for (let j = i; j < cards.length; j += 1) {
          revealDrawnCard(cards[j], getHandCardElement(cards[j]), true);
        }
        dom.handCount.textContent = `${cards.length} / ${cards.length}`;
        break;
      }

      const card = cards[i];
      revealDrawnCard(card, getHandCardElement(card));
      dom.handCount.textContent = `${i + 1} / ${cards.length}`;
      dom.liveStatus.textContent = `抽出 ${card.name}，${CONFIG.rarity[card.rarity].name}`;

      if (i === cards.length - 1) break;
      await sleepT(Math.min(230,1950/cards.length)+Math.min(getDrawExtraDelay(card),850/cards.length)+([3,4,5,7,10].includes(card.streak)?150:0));
    }

    if (roundId !== state.roundId) return;
    if (!state.skipCurrent) await sleepT(CONFIG.draw.cardIntervalMs);
    if (roundId !== state.roundId) return;
    finishDrawStep();
  }

  function finishDrawStep() {
    state.phase = "drawn";
    state.locked = false;
    state.skipCurrent = false;
    updateDrawButton();
    updateHud();
    setPotStatus(state.cooks?"等待出锅":"集齐三份鸡蛋，点击出锅！");
    const best=state.currentHand.reduce((a,b)=>a.streak>b.streak?a:b);
    dom.handHint.textContent=best.streak>=3?best.name+" ×"+best.streak+" · 点击出锅":"点击出锅";
    dom.handCount.textContent = `${state.currentHand.length} / ${state.currentHand.length}`;
    dom.liveStatus.textContent = "食材已抽齐，点击出锅";
    if (state.holdActive) scheduleHeldAction();
  }

  function createFlightCard(card, rect) {
    const element = document.createElement("div");
    element.className = `flight-card rarity-${card.rarity}`;
    element.setAttribute("aria-hidden", "true");
    element.style.left = rect.left + "px";
    element.style.top = rect.top + "px";
    element.style.width = rect.width + "px";
    element.style.height = rect.height + "px";
    element.style.cssText += ";" + cardToneStyle(card);
    element.innerHTML = cardMarkup(card);
    return element;
  }

  async function flyCardToPot(card) {
    const source = dom.handLayout.querySelector(`.hand-card[data-uid="${card.uid}"]`);
    if (!source) return;

    const baseRect = source.getBoundingClientRect();
    source.classList.add("is-lifting");
    await sleepT(CONFIG.timing.popMs);

    const mouth = document.querySelector(".pot-mouth");
    const mouthRect = mouth.getBoundingClientRect();
    const targetX = mouthRect.left + mouthRect.width / 2;
    const targetY = mouthRect.top + mouthRect.height / 2;
    const startX = baseRect.left + baseRect.width / 2;
    const startY = baseRect.top + baseRect.height / 2;
    const dx = targetX - startX;
    const dy = targetY - startY;

    const flight = createFlightCard(card, baseRect);
    flight.style.transform = "translateY(calc(var(--pop-lift) * -1)) scale(" + CONFIG.timing.popScale + ")";
    dom.flyingLayer.appendChild(flight);

    source.classList.remove("is-lifting");
    source.classList.add("is-spent");

    void flight.offsetWidth;
    flight.style.transition = "transform " + t(CONFIG.timing.flyMs) + "ms " + CONFIG.timing.flyEase;
    flight.style.transform = `translate(${dx}px, ${dy}px) scale(${CONFIG.timing.potLandingScale})`;

    await sleepT(CONFIG.timing.flyMs);
    flight.remove();
    addIngredientToPot(card);
  }

  function addIngredientToPot(card) {
    const icon = document.createElement("span");
    icon.className = `food-icon pot-icon icon-${card.icon} rarity-${card.rarity}`;
    icon.classList.add("is-new");
    if (card.isNew) {
      icon.insertAdjacentHTML("beforeend", '<span class="new-corner new-marker">NEW</span>');
      noteNewBadge();
    }
    dom.ingredientTray.appendChild(icon);

    window.setTimeout(() => icon.classList.remove("is-new"), t(CONFIG.timing.potIconInMs) + 60);
    dom.potScene.classList.add("is-hot");
    window.setTimeout(() => dom.potScene.classList.remove("is-hot"), t(240));

    const inPot = dom.ingredientTray.children.length;
    setPotStatus(`食材入锅 ${inPot} / ${state.currentHand.length}`);
    dom.liveStatus.textContent = `${card.name} 已入锅`;
    handleIngredientLanding(card);
  }

  function triggerDrawCardFeedback(card, cardEl) {
    card.drawEffectPlayed = true;

    if (card.rarity === "legendary") {
      cardEl.classList.add("pop-legend");
      triggerHitStop(CONFIG.timing.legendaryHitStopMs);
      triggerShake();
      showRarityFlash("purple");
      spawnCardParticles(cardEl, ["#c39bff", "#8b4bb5", "#e7d4ff", "#ffd447"], 14, 20);
      AudioFX.cardLegendary();
      vibratePulse();
    } else if (card.rarity === "rare") {
      cardEl.classList.add("pop-rare");
      showRarityFlash("gold");
      spawnCardParticles(cardEl, ["#ffd447", "#ffe9be", "#ffb02e", "#fff3c2"], 8, 12);
      AudioFX.card();
      AudioFX.cardRare();
      vibratePulse();
    } else {
      AudioFX.card();
    }

    if (card.isNew) {
      cardEl.classList.add("pop-new");
      flashScreen();
      AudioFX.newPop();
      noteNewBadge();
    }
  }

  function handleIngredientLanding(card) {
    // 稀有/传说/新食材的抽卡弹出反馈已在第一步播放，入锅不再重复。
    if (card.drawEffectPlayed) return;

    if (card.rarity === "legendary") {
      triggerHitStop(CONFIG.timing.legendaryHitStopMs);
      triggerShake();
      showRarityFlash("purple");
      spawnPotParticles(
        ["#c39bff", "#8b4bb5", "#e7d4ff", "#ffd447", "#7b4bb5"],
        CONFIG.particles.legendaryIngredientMinCount,
        CONFIG.particles.legendaryIngredientMaxCount
      );
      AudioFX.cardLegendary();
      vibratePulse();
    } else if (card.rarity === "rare") {
      showRarityFlash("gold");
      spawnPotParticles(
        ["#ffd447", "#ffe9be", "#ffb02e", "#fff3c2"],
        CONFIG.particles.rareIngredientMinCount,
        CONFIG.particles.rareIngredientMaxCount
      );
      AudioFX.card();
      AudioFX.cardRare();
      vibratePulse();
    } else {
      AudioFX.card();
    }

    if (card.isNew) {
      flashScreen();
      AudioFX.newPop();
      noteNewBadge();
    }
  }

  /* =========================================================
     菜肴揭晓
     ========================================================= */
  function makeDishRow(dish, isNew) {
    const recipe = dish.recipe;
    const usedIcons = dish.usedCards
      .map((card) => `<span class="food-icon used-icon icon-${card.icon}"></span>`)
      .join("");
    const row = document.createElement("div");
    row.className = `dish-row${dish.isRare ? " is-rare" : ""}`;
    row.style.setProperty("--dish-accent", recipe.accent || "#ffe9be");

    const rareTag = dish.isRare&&!recipe.combo ? `<span class="rare-tag">${CONFIG.dishTiers[recipe.tier].name}</span>` : "";
    const newBadge = isNew ? '<span class="new-badge new-marker">NEW</span>' : "";

    row.setAttribute(
      "aria-label",
      `${recipe.name}，${CONFIG.dishTiers[recipe.tier].name}，倍率 ${formatMultiplier(dish.multiplier)}，获得 ${dish.score} 分`
    );
    row.innerHTML =
      dishArtHtml(recipe, "", dish.usedCards).replace(
        "</div>",
        `${rareTag}</div>`
      ) +
      '<div class="dish-body">' +
        '<div class="dish-title">' +
          `<span class="dish-name">${recipe.name}</span>` +
          `<span class="dish-mult">×${formatMultiplier(dish.multiplier)}</span>` +
          newBadge +
        '</div>' +
        `<div class="dish-used"><span class="flavor">${tasteTag(recipe)}</span>${usedIcons}</div>` +
      '</div>' +
      `<div class="dish-gain">+${dish.score}</div>`;

    return row;
  }

  function triggerDishFeedback(row, dish, isNew) {
    if (dish.isRare) {
      AudioFX.rareDish();
      triggerHitStop(CONFIG.timing.rareDishHitStopMs);
      triggerShake();
      showRarityFlash(dish.recipe.tier==="epic"?"purple":"gold");
      spawnDishParticles(
        row,
        "#ffd447",
        CONFIG.particles.rareDishMinCount,
        CONFIG.particles.rareDishMaxCount
      );
      vibratePulse();
    } else {
      AudioFX.reveal();
      triggerHitStop(CONFIG.timing.hitStopMs);
      triggerShake();
      spawnDishParticles(row, dish.recipe.accent);
    }

    if (isNew) {
      flashScreen();
      AudioFX.newPop();
      noteNewBadge();
    }
  }

  async function revealDishes(result) {
    dom.dishBoard.classList.toggle("crowded",result.dishes.length>3);
    dom.dishBoard.hidden = false;
    dom.dishBoard.innerHTML = "";
    dom.potZone.classList.add("showing-results");
    state.pendingNewDishes = [];

    if (result.secretSauce) {
      dom.dishBoard.insertAdjacentHTML(
        "beforeend",
        '<div class="buff-line"><span class="food-icon icon-sauce"></span>悖论秘酱生效 · 本局菜肴 ×1.3</div>'
      );
    }

    const freshThisRound = new Set();

    for (let i = 0; i < result.dishes.length; i += 1) {
      const dish = result.dishes[i];
      const recipeId = dish.recipe.id;
      const isNew = !state.discoveredDishes.has(recipeId) && !freshThisRound.has(recipeId);
      if (isNew) {
        freshThisRound.add(recipeId);
        dish.isNew = true;
        state.pendingNewDishes.push(dish);
      } else {
        dish.isNew = false;
      }

      const row = makeDishRow(dish, isNew);
      dom.dishBoard.appendChild(row);

      requestAnimationFrame(() => {
        row.classList.add("is-revealed");
      });

      dom.handHint.textContent = i ? (i+1)+" 连击！" : "上菜啦";
      triggerDishFeedback(row, dish, isNew);
      dom.liveStatus.textContent =
        `揭晓 ${dish.name}，${CONFIG.dishTiers[dish.recipe.tier].name}，` +
        `倍率 ${formatMultiplier(dish.multiplier)}，获得 ${dish.score} 分`;

      const wait = dish.isRare
        ? CONFIG.timing.rareDishHoldMs
        : (i < result.dishes.length - 1 ? CONFIG.timing.revealIntervalMs : CONFIG.timing.postRevealMs);

      if (wait > 0) await sleepT(Math.min(wait,2600/result.dishes.length));
    }

    if (state.pendingNewDishes.length > 0) {
      const previousPhase = state.phase;
      state.phase = "showcase";
      updateDrawButton();
      clearHold();
      await showNewDishShowcase();
      state.phase = previousPhase;
      updateDrawButton();
    }

    updateCollectionHud();
  }

  /* =========================================================
     分数滚动 / 回合流程
     ========================================================= */
  function animateNumber(from, to, duration, onUpdate) {
    const startValue = Math.round(from);
    const endValue = Math.round(to);
    const delta = endValue - startValue;
    if (state.skipCurrent || duration <= 0 || delta === 0) {
      onUpdate(endValue);
      return Promise.resolve();
    }
    const startTime = performance.now();

    return new Promise((resolve) => {
      function frame(now) {
        if (state.skipCurrent) {
          onUpdate(endValue);
          resolve();
          return;
        }
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.round(startValue + delta * eased);
        onUpdate(value);
        if (progress < 1) {
          requestAnimationFrame(frame);
        } else {
          onUpdate(endValue);
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  async function scoreRound(roundScore) {
    state.roundScore = roundScore;
    state.displayRound = 0;
    updateRoundHud();

    await animateNumber(0, roundScore, t(CONFIG.timing.roundScoreRollMs), (value) => {
      state.displayRound = value;
      updateRoundHud();
    });

    await sleepT(CONFIG.timing.scoreGapMs);

    const fromTotal = state.totalScore;
    const toTotal = fromTotal + roundScore;

    await animateNumber(fromTotal, toTotal, t(CONFIG.timing.totalScoreRollMs), (value) => {
      state.displayTotal = value;
      updateTotalHud();
    });

    state.totalScore = toTotal;
    state.displayTotal = toTotal;
    state.roundScore = roundScore;
    updateTotalHud();
    updateRoundHud();
    dom.liveStatus.textContent = `本局获得 ${roundScore} 分，总积分 ${state.totalScore} 分`;
  }

  function resetForNewRound() {
    state.currentDishes = [];
    state.currentResult = null;
    state.pendingNewIngredients = [];
    state.pendingNewDishes = [];
    state.displayRound = 0;
    state.roundScore = 0;
    updateRoundHud();

    dom.potZone.classList.remove("showing-results");
    dom.dishBoard.hidden = true;
    dom.dishBoard.innerHTML = "";
    dom.screenFlash.classList.remove("is-flashing");
    dom.rarityFlash.classList.remove("is-active");
    dom.ingredientTray.innerHTML = "";
    dom.particleLayer.innerHTML = "";
    dom.drawParticleLayer.innerHTML = "";
    dom.steamLayer.innerHTML = "";
    dom.potScene.classList.remove("is-hot");
    dom.potScene.classList.remove("is-lid-closed");
    dom.game.classList.remove("is-hitstop", "is-shaking");
    dom.newShowcase.hidden = true;
    setPotStatus(state.totalScore ? "食材就绪，点击抽卡" : "点击抽卡，准备第一锅");
    dom.handHint.textContent = "等待抽取";
    dom.liveStatus.textContent = "新一轮抽取";
  }

  async function runRound(roundId) {
    const hand = state.currentHand;

    try {
      const flights = [];
      for (let i = 0; i < hand.length; i += 1) {
        flights.push(flyCardToPot(hand[i]));
        if (i < hand.length - 1) await sleepT(Math.min(CONFIG.timing.cardIntervalMs,1050/hand.length));
      }

      await Promise.all(flights);
      if (roundId !== state.roundId) return;

      dom.handHint.textContent = "全部入锅";
      dom.handCount.textContent = `0 / ${state.currentHand.length}`;
      setPotStatus("猫猫搅拌中");
      setPhase("cooking");
      dom.potScene.classList.add("is-lid-closed");
      await sleepT(CONFIG.timing.lidCloseMs);
      await sleepT(CONFIG.timing.lidHoldMs);

      const recipeTable = buildRecipeEvaluationTable();
      const result = matchBestDishes(hand, recipeTable);
      state.record=Math.max(state.record,...result.dishes.map(d=>d.recipe.streak||0));
      state.currentResult = result;
      state.currentDishes = result.dishes;

      setPhase("revealing");
      setPotStatus("出锅！");
      dom.potScene.classList.remove("is-lid-closed");
      await sleepT(CONFIG.timing.lidOpenMs);

      spawnSteam();
      AudioFX.steam();
      await sleepT(CONFIG.timing.steamDelayMs);

      if (!state.fastForward) await sleepPause(CONFIG.timing.normalSteamPauseMs);

      await revealDishes(result);
      if (roundId !== state.roundId) return;

      if (!state.fastForward) await sleepPause(CONFIG.timing.normalResultPauseMs);

      const selected=await chooseMeal(result.dishes);
      setPhase("scoring");
      setPotStatus("揭晓完毕");
      await scoreRound(result.totalScore);
      if (roundId !== state.roundId) return;

      acceptMeal(selected);
      state.cooks++;
      recordRound(result);
      const award=awardCookbook();
      saveGame();

      const thresholdReached = state.totalScore >= nextUnlockThreshold();
      const pityReached = state.drawsSinceUpgrade >= CONFIG.unlock.pityDraws;
      if (thresholdReached || pityReached) {
        performAutoUnlock();
      }
      await feedHoney(selected);
      if(award)await showCookbookAward(award);
      await finishWishes();
      finishRound();
    } catch (error) {
      console.error(error);
      dom.game.classList.remove("is-hitstop", "is-shaking");
      dom.potScene.classList.remove("is-lid-closed");
      finishRound();
    }
  }

  function finishRound() {
    state.phase = "ready";
    state.locked = false;
    state.skipCurrent = false;
    state.pendingNewIngredients = [];
    state.pendingNewDishes = [];
    updateDrawButton();
    updateHud();
    setPotStatus("出锅！点击抽卡继续");
    const count = state.currentDishes.length;
    ui("roundShare").hidden=!count;
    dom.handHint.textContent = (count>1?count+" 连击 · ":"")+mealNote;
    dom.handCount.textContent = `0 / ${state.currentHand.length}`;

    if (state.holdActive) scheduleHeldAction();
  }

  function startDrawStep() {
    if (!ui("lobby").hidden || state.phase !== "ready" || state.locked || state.codexOpen) return;
    if (state.newBadgesActive) clearNewBadges();

    beginFeeding();
    mealNote="";
    ui("roundShare").hidden=true;
    state.roundId += 1;
    safeBackup();
    state.drawsSinceUpgrade += 1;
    state.lastActionAt = performance.now();
    state.phase = "drawing";
    state.locked = true;
    state.skipCurrent = false;
    updateDrawButton();

    resetForNewRound();
    state.currentHand = drawCards();
    renderHand(state.currentHand, true);
    updateHud();
    setPotStatus("抽取食材");
    dom.handHint.textContent = "抽取中";
    dom.handCount.textContent = `0 / ${state.currentHand.length}`;
    dom.liveStatus.textContent = `准备抽取 ${state.currentHand.length} 张食材`;

    runDrawAnimation(state.roundId);
  }

  async function startCookStep() {
    if (state.phase !== "drawn" || state.locked || state.codexOpen) return;

    state.locked = true;
    state.skipCurrent = false;
    state.lastActionAt = performance.now();

    if (state.pendingNewIngredients.length > 0) {
      state.phase = "showcase";
      updateDrawButton();
      clearHold();
      await showNewIngredientShowcase();
    }

    state.phase = "cooking";
    state.locked = true;
    updateDrawButton();
    setPotStatus("食材入锅");
    dom.handHint.textContent = "逐张入锅";
    dom.liveStatus.textContent = "出锅动画开始";

    runRound(state.roundId);
  }

  /* =========================================================
     新食材放大确认
     ========================================================= */
  function makeShowcaseCard(ingredient) {
    const rarity = CONFIG.rarity[ingredient.rarity];
    const special = ingredient.special
      ? `${ingredient.special.name} · ${ingredient.special.description}`
      : "首次收录，确认后加入料理图鉴";

    return (
      `<div class="new-showcase-card rarity-${ingredient.rarity}">` +
        '<span class="new-showcase-icon-wrap">' +
          `<span class="food-icon new-showcase-icon icon-${ingredient.icon || ingredient.id}"></span>` +
        "</span>" +
        '<span class="new-showcase-copy">' +
          '<span class="new-showcase-name">' +
            `<span>${ingredient.name}</span>` +
            `<span class="new-showcase-rarity">${rarity.name} · NEW</span>` +
          "</span>" +
          `<span class="new-showcase-special">${special}</span>` +
        "</span>" +
      "</div>"
    );
  }

  function makeShowcaseDishCard(dish) {
    const recipe = dish.recipe;
    const tier = CONFIG.dishTiers[recipe.tier] || CONFIG.dishTiers.base;
    const art = dishArtHtml(recipe, "new-showcase-dish", dish.usedCards);
    const entry = getRecipe(recipe.id);

    return (
      `<div class="new-showcase-card tier-${recipe.tier}${recipe.isRare ? " is-rare" : ""}">` +
        `<div class="new-showcase-dish-wrap">${art}</div>` +
        '<span class="new-showcase-copy">' +
          '<span class="new-showcase-name">' +
            `<span>${recipe.name}</span>` +
            `<span class="new-showcase-rarity">${tasteTag(recipe)} · ${tier.name} · NEW</span>` +
          "</span>" +
          `<span class="new-showcase-special">${recipe.streak>=7?"收录 "+entry.name+" · ":""}倍率 ×${formatMultiplier(dish.multiplier)} · 本局 +${dish.score}</span><button class="mini" data-poster="${recipe.id}" data-score="${dish.score}">晒料理</button>` +
        "</span>" +
      "</div>"
    );
  }

  function openNewShowcase(options) {
    showcaseKind = options.kind;
    dom.newShowcase.dataset.kind=showcaseKind;
    const counts = getCollectionCounts();
    dom.newShowcaseKicker.textContent = options.kicker;
    dom.newShowcaseTitle.textContent = options.title;
    dom.newShowcaseSub.textContent =
      `确认后收入图鉴 · 当前 ${counts.total}/${counts.allTotal}`;
    dom.newShowcaseList.innerHTML = options.cardsHtml;
    dom.newShowcase.hidden = false;
    dom.newShowcaseList.scrollTop=0;
    dom.newShowcaseConfirm.focus({ preventScroll: true });

    if (options.rareType === "purple") {
      showRarityFlash("purple");
    } else if (options.rareType === "gold") {
      showRarityFlash("gold");
    }
    flashScreen();
    AudioFX.newPop();

    return new Promise((resolve) => {
      newShowcaseResolver = resolve;
    });
  }

  function showNewIngredientShowcase() {
    const ingredients = state.pendingNewIngredients.slice();
    if (ingredients.length === 0) return Promise.resolve();

    let rareType = null;
    if (ingredients.some((ingredient) => ingredient.rarity === "legendary")) {
      rareType = "purple";
    } else if (ingredients.some((ingredient) => ingredient.rarity === "rare")) {
      rareType = "gold";
    }

    return openNewShowcase({
      kind: "ingredients",
      kicker: "NEW INGREDIENT",
      title: "新食材收录",
      cardsHtml: ingredients.map(makeShowcaseCard).join(""),
      rareType
    });
  }

  function showNewDishShowcase() {
    const dishes = state.pendingNewDishes.slice();
    if (dishes.length === 0) return Promise.resolve();

    let rareType = null;
    if (dishes.some((dish) => dish.recipe.tier === "rare")) {
      rareType = "gold";
    } else if (dishes.some((dish) => dish.recipe.tier === "fallback")) {
      rareType = "purple";
    }

    return openNewShowcase({
      kind: "dishes",
      kicker: "NEW DISH",
      title: "新菜肴收录",
      cardsHtml: dishes.map(makeShowcaseDishCard).join(""),
      rareType
    });
  }

  function confirmNewShowcase() {
    if (dom.newShowcase.hidden) return;

    if (showcaseKind === "ingredients") {
      state.pendingNewIngredients.forEach((ingredient) => {
        if (!state.discoveredIngredients.has(ingredient.id)) {
          state.discoveredIngredients.add(ingredient.id);
          markFirstAchieved("ingredient", ingredient.id);
        }
      });

      state.currentHand.forEach((card) => {
        if (card.isNew) card.isNew = false;
      });
      state.pendingNewIngredients = [];
    } else if(showcaseKind==="dishes"){
      state.pendingNewDishes.forEach((dish) => {
        const recipeId = dish.recipe.id;
        if (!state.discoveredDishes.has(recipeId)) {
          state.discoveredDishes.add(recipeId);
          markFirstAchieved("dish", recipeId);
        }
        dish.isNew = false;
      });
      state.pendingNewDishes = [];
    }

    clearNewBadges();
    dom.newShowcase.hidden = true;
    updateHud();
    if (state.codexOpen) renderCodex();
    saveGame();

    const resolve = newShowcaseResolver;
    newShowcaseResolver = null;
    if (resolve) resolve();
  }

  /* =========================================================
     自动解锁（固定轮换，不打断循环）
     ========================================================= */
  function pickLockedIngredientForUnlock() {
    return unlockQueue.find(i=>!state.unlockedIngredients.has(i.id));
  }

  function pickDishForAutoBoost() {
    const discovered = CONFIG.recipes.filter((recipe) => !recipe.gift&&state.discoveredDishes.has(recipe.id));
    if (discovered.length === 0) return null;
    return discovered[Math.floor(Math.random() * discovered.length)];
  }

  function performAutoUnlock() {
    const ordinal = state.upgrades + 1;
    const rule = CONFIG.unlock;
    let toastText = "";
    let kind = "none";

    if (rule.ingredientOrdinals.includes(ordinal)) {
      const ingredient = pickLockedIngredientForUnlock();
      if (ingredient) {
        state.unlockedIngredients.add(ingredient.id);
        toastText = `解锁：${ingredient.name}`;
        kind = "ingredient";
      }
    }

    if (rule.drawOrdinals.includes(ordinal) && state.drawCount < CONFIG.maxDrawCount) {
      state.drawCount = Math.min(CONFIG.maxDrawCount, state.drawCount + 1);
      toastText += (toastText?" · ":"")+"抽卡 +1";
      kind = "draw";
    }

    if (!toastText && ordinal >= rule.dishBonusFromOrdinal) {
      const recipe = pickDishForAutoBoost();
      if (recipe) {
        const next = (state.dishBonuses[recipe.id] || 0) + rule.dishMultiplierBonus;
        state.dishBonuses[recipe.id] = round2(next);
        toastText = `菜谱强化：${recipe.name} +10%`;
        kind = "dish";
      }
    }

    state.upgrades += 1;
    state.drawsSinceUpgrade = 0;
    updateHud();
    saveGame();

    if (toastText) {
      showUnlockToast(toastText);
      dom.liveStatus.textContent = toastText;
    } else {
      dom.liveStatus.textContent = `自动解锁 ${ordinal}`;
    }
    return { ordinal, kind, toastText };
  }

  /* =========================================================
     长按连续抽卡
     ========================================================= */
  function clearHold() {
    state.holdActive = false;
    state.holdPointerId = null;
    window.clearTimeout(holdTimer);
  }

  function scheduleHeldAction() {
    window.clearTimeout(holdTimer);
    if (!state.holdActive) return;
    const elapsed = performance.now() - state.lastActionAt;
    const delay = Math.max(0, CONFIG.timing.longPressIntervalMs - elapsed);
    holdTimer = window.setTimeout(() => {
      if (!state.holdActive || state.locked || state.codexOpen) return;
      if (state.phase === "drawn") {
        startCookStep();
      } else if (state.phase === "ready") {
        startDrawStep();
      }
    }, delay);
  }

  function performMainAction() {
    if (state.locked || state.codexOpen) return;
    if (state.phase === "ready") {
      startDrawStep();
    } else if (state.phase === "drawn") {
      startCookStep();
    }
  }

  function onDrawPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (state.locked || state.codexOpen) return;
    if (state.phase !== "ready" && state.phase !== "drawn") return;
    event.preventDefault();
    AudioFX.unlock();
    state.holdActive = true;
    state.holdPointerId = event.pointerId;
    performMainAction();
  }

  function onGlobalPointerEnd(event) {
    if (state.holdPointerId === null) return;
    if (event.pointerId !== state.holdPointerId) return;
    clearHold();
  }

  function onDrawKeyDown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (state.locked || state.codexOpen) return;
    if (state.phase !== "ready" && state.phase !== "drawn") return;
    event.preventDefault();
    AudioFX.unlock();
    performMainAction();
  }

  function handleTotalTap() {
    state.debugClicks += 1;
    window.clearTimeout(debugTapTimer);
    debugTapTimer = window.setTimeout(() => {
      state.debugClicks = 0;
    }, 900);

    if (state.debugClicks >= 5) {
      state.debugClicks = 0;
      setDebugVisible(!state.debugVisible);
    }
  }

  function bindEvents() {
    dom.drawBtn.addEventListener("pointerdown", onDrawPointerDown);
    dom.drawBtn.addEventListener("keydown", onDrawKeyDown);
    dom.drawBtn.addEventListener("contextmenu", (event) => event.preventDefault());

    window.addEventListener("pointerup", onGlobalPointerEnd, true);
    window.addEventListener("pointercancel", onGlobalPointerEnd, true);
    window.addEventListener("blur", clearHold);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearHold();
      if (!document.hidden && AudioFX.ctx && AudioFX.ctx.state === "suspended") {
        AudioFX.ctx.resume();
      }
    });

    // 任意点击消除 NEW 角标（不会阻止按钮本身的行为）
    document.addEventListener("pointerdown", () => {
      if (state.newBadgesActive) clearNewBadges();
    }, true);

    dom.totalScore.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      handleTotalTap();
    });

    dom.fastBtn.addEventListener("click", () => {
      setFastForward(!state.fastForward);
    });

    dom.soundToggle.addEventListener("click", () => {
      AudioFX.enabled = !AudioFX.enabled;
      if (AudioFX.enabled) {
        AudioFX.unlock();
        AudioFX.tone(523.25, 0.07, { type: "square", volume: 0.3 });
      }
      syncSoundButton();
    });

    dom.skipBtn.addEventListener("click", requestSkip);
    dom.newShowcaseConfirm.addEventListener("click", confirmNewShowcase);
    dom.resetBtn.addEventListener("click", () => { if(confirm("清空全部积分、图鉴与厨房进度？此操作无法撤销。")) resetGame(); });

    dom.collectionBtn.addEventListener("click", openCodex);
    dom.codexClose.addEventListener("click", closeCodex);
    dom.codexOverlay.addEventListener("pointerdown", (event) => {
      if (event.target === dom.codexOverlay) closeCodex();
    });
    dom.codexIngredientTab.addEventListener("click", () => {
      state.codexTab = "ingredients";
      renderCodex();
    });
    dom.codexDishTab.addEventListener("click", () => {
      state.codexTab = "dishes";
      renderCodex();
    });

    dom.debugClose.addEventListener("click", () => setDebugVisible(false));

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape"||document.querySelector("dialog[open]")) return;
      if (!dom.codexOverlay.hidden) closeCodex();
      if (state.debugVisible) setDebugVisible(false);
    });
  }

  /* =========================================================
     初始化
     ========================================================= */
  const ui = id => document.getElementById(id);
  function refreshKitchen(){
    const next = state.upgrades + 1;
    const nextFood=pickLockedIngredientForUnlock();
    const more=CONFIG.unlock.drawOrdinals.includes(next)&&state.drawCount<20;
    const reward=nextFood?nextFood.name+(more?" +1抽":""):more?"抽卡数 +1":"菜肴加成";
    const target = nextUnlockThreshold();
    const scoreRatio = state.totalScore / target;
    const pityRatio = state.drawsSinceUpgrade / CONFIG.unlock.pityDraws;
    const pct = Math.min(100,Math.floor(100*Math.max(scoreRatio,pityRatio)));
    ui("growth").title = "累计 "+target+" 分或完成 "+CONFIG.unlock.pityDraws+" 轮即可升级，进度取较高值";
    ui("goal").textContent = "厨房 Lv."+next+" "+pct+"% → "+reward;
    ui("meter").style.width = pct+"%";
    ui("homeKitchen").disabled = state.phase !== "ready" || state.locked;
    ui("gameContainer").dataset.phase = state.phase;
    const c = getCollectionCounts();
    ui("cookMeter").textContent=state.cooks+" 锅 · 再 "+(10-state.cooks%10)+" 锅有礼";
    ui("summary").textContent = !state.cooks?"猫猫掌勺，挑一道喂给仓鼠":"累计 "+state.cooks+" 锅"+"　·　图鉴 "+c.total+" / "+c.allTotal+(c.total===c.allTotal?"　★ 全收集":"");
  }
  function showHall(show){
    document.body.classList.toggle("atHome",show);ui("lobby").hidden = !show;
    for(const el of document.querySelectorAll(".top-zone,.action-zone,#homeKitchen,#bay")) el.inert = show;
    refreshKitchen();
    (show ? ui("enterKitchen") : dom.drawBtn).focus({preventScroll:true});
  }
  function showPanel(settings){
    ui("sheet").hidden=false;
    document.querySelector(".welcome").inert=true;
    ui("saveOpen").hidden=!settings;
    ui("achieveShare").hidden=settings;
    ui("achieveShare").onclick=openProfile;
    ui("sheetTitle").textContent=settings?"厨房设置":"料理成就";
    const box=ui("details");
    box.replaceChildren();
    if(settings){
      for(const [name,button,read] of [
        ["音效",dom.soundToggle,()=>AudioFX.enabled],
        ["快进",dom.fastBtn,()=>state.fastForward]]){
        const row=document.createElement("button");
        const sync=()=>row.textContent=name+"　"+(read()?"开启":"关闭");
        row.onclick=()=>{button.click();sync();};
        sync();box.append(row);
      }
    }else{
      const c=getCollectionCounts();
      for(const [label,n,max] of [["下一份十锅礼",state.cooks,10+state.cooks-state.cooks%10],["同食材最高连击",state.record,20],["初次出锅",c.dishes,1],["私房菜单",c.dishes,10],["食材大师",c.ingredients,c.ingredientTotal],["全席主厨",c.dishes,c.dishTotal],["珍藏全图鉴",c.total,c.allTotal]]){
        const row=document.createElement("p");
        row.textContent=(n>=max?"★ ":"☆ ")+label+"　"+Math.min(n,max)+" / "+max;
        box.append(row);
      }
    }
    ui("backLobby").focus();
  }
  function bindKitchen(){
    ui("dishFilter").onchange=renderCodex;
    const explainGrowth = () => showUnlockToast("累计 "+nextUnlockThreshold().toLocaleString()+" 分或再完成 "+Math.max(1, CONFIG.unlock.pityDraws-state.drawsSinceUpgrade+(state.phase==="ready"?0:1))+" 轮升级");
    ui("growth").onclick=explainGrowth;
    ui("growth").onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();explainGrowth()}};
    ui("enterKitchen").onclick=async()=>{
      if(typeof readyArt==="function"&&!await readyArt())return;
      showHall(false);
      await resumeWishes();
    };
    ui("homeKitchen").onclick=()=>{clearHold();showHall(true)};
    ui("browse").onclick=openCodex;
    ui("badges").onclick=()=>showPanel(false);
    ui("options").onclick=()=>showPanel(true);
    ui("backLobby").onclick=()=>{ui("sheet").hidden=true;document.querySelector(".welcome").inert=false;ui("enterKitchen").focus()};
    try {
      const settings=JSON.parse(localStorage.getItem(CONFIG.storagePrefix+"settings") || "{}");
      if(typeof settings.audio==="boolean") AudioFX.enabled=settings.audio;
      if(Number.isInteger(settings.petIndex)&&pets[settings.petIndex])petIndex=settings.petIndex;
      if(Number.isInteger(settings.plan)&&menus[settings.plan])plan=settings.plan;
      syncSoundButton();
      setFastForward(settings.fast===true);
    } catch {}
    const remember=()=>{
      try {localStorage.setItem(CONFIG.storagePrefix+"settings",JSON.stringify({audio:AudioFX.enabled,fast:state.fastForward,plan,petIndex,mode:feedingMode,flavor:preferredTaste}))} catch {}
    };
    bindPantry(remember);
    bindFeeding(remember,readJson(prefix+"settings",{}));
    bindPets(remember);
    dom.soundToggle.addEventListener("click",remember);
    dom.fastBtn.addEventListener("click",remember);
    showHall(true);
  }
  function awardCookbook(){
    if(state.cooks%10!==0)return null;
    const unseen=CONFIG.recipes.filter(r=>!state.discoveredDishes.has(r.id));
    const gift=unseen.find(r=>r.gift===state.cooks);
    const candidates=unseen.filter(r=>!r.gift);
    const special=candidates.filter(r=>["epic","legend","myth"].includes(r.tier)&&!r.combo);
    const pool=special.length?special:candidates;
    const recipe=gift||pool[Math.floor(Math.random()*pool.length)];
    if(!recipe){
      const boost=pickDishForAutoBoost();
      if(!boost)return null;
      state.dishBonuses[boost.id]=round2((state.dishBonuses[boost.id]||0)+.25);
      return {recipe:boost,boost:true};
    }
    state.discoveredDishes.add(recipe.id);
    markFirstAchieved("dish",recipe.id);
    return {recipe};
  }

  async function showCookbookAward(award){
    const r=award.recipe;
    state.phase="showcase";
    updateDrawButton();
    clearHold();
    const wait=openNewShowcase({
      kind:"milestone",kicker:"第 "+state.cooks+" 锅",rareType:"gold",
      title:award.boost?"全图鉴纪念加成":"十锅纪念 · 新图鉴",
      cardsHtml:`<div class="souvenir">${dishArtHtml(r)}<strong>${r.name}</strong><small>${award.boost?"基础倍率加成 +25%":recipeNotes(r)}</small></div>`
    });
    dom.newShowcaseSub.textContent=award.boost?"已自动强化":"已收藏 · 可在图鉴中点开大图";
    dom.newShowcaseList.insertAdjacentHTML("beforeend",`<button class="mini" data-poster="${r.id}">晒纪念料理</button> ${milestones.includes(state.cooks)?'<button class="mini" id="seeReport">查看厨师人格</button>':""}`);
    if(ui("seeReport"))ui("seeReport").onclick=openProfile;
    dom.newShowcaseConfirm.textContent="继续烹饪";
    await wait;
    dom.newShowcaseConfirm.textContent="确认收入图鉴";
  }

  function bindGallery(){
    const popup=ui("foodDetail");
    const inspect=event=>{
      const tile=event.target.closest("[data-detail]");
      if(!tile)return;
      const r=getRecipe(tile.dataset.detail);
      ui("detailBody").innerHTML=`<div class="souvenir">${dishArtHtml(r)}
        <strong>${r.name}</strong><small>${story(r)}</small><small>${CONFIG.dishTiers[r.tier].name} · ${recipeNotes(r)}</small>
        <small>${r.gift?"厨房纪念收藏":"基础倍率 ×"+r.multiplier}</small></div>`;
      ui("detailShare").dataset.poster=r.id;
      popup.showModal();
    };
    dom.codexBody.addEventListener("click",inspect);
    dom.codexBody.addEventListener("keydown",e=>{
      if(e.key==="Enter"||e.key===" "){e.preventDefault();inspect(e)}
    });
    ui("closeDetail").onclick=()=>popup.close();
    popup.onclick=e=>{if(e.target===popup)popup.close()};
  }

  // Records begin with the first scored round in 2.4. Existing lifetime counters stay intact.
const emptyLog=()=>({rounds:0,best:0,chain:0,foods:{},meals:{},reports:[]});
let log=emptyLog();
const milestones=[10,30,50,100];
function countUp(map,key){map[key]=(map[key]||0)+1}
function favorite(map){return Object.keys(map).sort((a,b)=>map[b]-map[a]||a.localeCompare(b))[0]}
function recordRound(result){
  log.rounds++;
  log.best=Math.max(log.best,result.totalScore);
  log.chain=Math.max(log.chain,result.dishes.length);
  for(const c of state.currentHand)countUp(log.foods,c.id);
  log.flavors??=menus.map(()=>0);
  for(const d of result.dishes){
    countUp(log.meals,d.recipe.id);
    log.flavors[taste(d.recipe)]++;
  }
  if(milestones.includes(state.cooks)){
    const report=personality();
    log.reports.push({at:state.cooks,title:report.title});
  }
}
const personas=[
  ["地狱厨房继承人","锅说它想换个主人。"],
  ["星辰掌勺人","你掀开锅盖，银河就沸腾了。"],
  ["蛋炒饭圣体","听见蛋壳裂开的声音，米饭就知道你来了。"],
  ["火山料理师","你的厨房里，下雪也要撒辣椒。"],
  ["海鲜毁灭者","你一开火，整片海都安静了。"],
  ["芝士狂信徒","你和世界之间，只差一层拉丝。"],
  ["碳水之神","米饭盛好以后，你又下了一碗面。"],
  ["森林采味师","连蘑菇都主动来敲你的锅盖。"],
  ["肉食派大厨","开饭的钟声，是烤肉滋滋作响。"],
  ["连击魔术师","你把一口小锅，变成了整桌宴席。"],
  ["夜市发明家","菜单跟不上你的灵感。"]
];
function personality(){
  const food=getIngredient(favorite(log.foods)),dish=getRecipe(favorite(log.meals));
  const avg=(cond)=>Object.entries(log.meals).reduce((n,[id,v])=>n+(cond(getRecipe(id))?v:0),0)/Math.max(1,log.rounds);
  const dark=avg(r=>r.id.includes("dark")||r.name.includes("地狱"));
  const rare=avg(r=>["legend","myth"].includes(r.tier));
  const id=food?.id;
  const kind=dark>=.24?0:rare>=.18?1:id==="egg"?2:["spicy","chili","beanpaste"].includes(id)?3:
    food?.group==="sea"?4:id==="cheese"?5:food?.group==="grain"?6:food?.group==="veg"?7:food?.group==="meat"?8:log.chain>=4?9:10;
  return {title:personas[kind][0],line:personas[kind][1],food,dish};
}
const stories={
  combo_egg_5:"火山今天休假，番茄酱替它喷发。",combo_egg_3:"小猫把早晨卷进了蛋里。",
  dark_cuisine:"食材是无辜的，锅也是。",ultimate_dark:"请在这道菜开始点餐前吃掉它。",
  "dish_星夜十全锅":"喝完这锅汤，就能看见明天的晚饭。",
  "dish_深海龙宫宴":"海底的宫殿，今晚开在贝壳里。",
  "dish_暗黑料理·最终形态":"先眨眼的那一方负责洗碗。",
  "dish_黄金帝王宴":"连米粒都戴上了小皇冠。",
  combo_chicken_5:"凤凰涅槃时，顺手撒了点孜然。",
  tomato_egg:"番茄和鸡蛋都说，自己才是主角。",
  egg_rice:"锅铲一响，米粒全都跳起了舞。",
  treat_20:"草莓把最甜的秘密藏进了布丁。",
  treat_21:"每一口都能咬到一点月光。",treat_22:"云朵搬进杯子，开始卖抹茶。",treat_23:"甜点时间永远指向现在。"
};
function story(r){
  if(stories[r.id])return stories[r.id];
  const food=getIngredient(r.ingredient||r.parts[0]?.[0])?.name||"小猫";
  const lines=[food+"宣布，今天由它负责压轴。","锅盖刚揭开，隔壁的猫就搬来了。",food+"躲进锅里，出来时换了个名字。","这道菜的保质期取决于你的手速。","大厨说只尝一口，后来盘子就空了。","夜市打烊前，最后一份留给了你。","本来想留给明天，香味不同意。",food+"的秘密配方，连锅铲都不知道。"];
  return lines[r.plate%lines.length];
}
function openProfile(){
  const p=personality(),ready=state.cooks>=10&&log.rounds>0;
  const n=milestones.find(x=>x>state.cooks);
  const stats=[["累计出锅",state.cooks],["最高单锅",log.best],["单锅最多菜",log.chain],["同食材最高连击",state.record],["最爱食材",p.food?.name||"待发现"],["本命料理",p.dish?.name||"待发现"]];
  ui("chefBody").innerHTML=`<small>深夜食堂 · 厨师手账</small>
    <h2>${ready?p.title:"见习小厨师"}</h2>
    ${p.dish?dishArtHtml(p.dish):'<div class="chefEgg food-icon icon-egg"></div>'}
    <p>${ready?p.line:state.cooks<10?"再做 "+(10-state.cooks)+" 锅，解锁厨房人格。":"再做一锅，生成你的第一份报告。"}</p>
    <div class="dataGrid">${stats.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join("")}</div>
    <small>已统计新版 ${log.rounds} 锅 · 人格仅供娱乐</small>
    <p>${log.reports.map(x=>"第 "+x.at+" 锅 · "+x.title).join("<br>")}</p>
    ${n?"<small>第 "+n+" 锅留存下一份报告</small>":""}`;
  ui("chefShare").textContent=ready?"分享人格报告":"分享厨房名片";
  ui("chefDialog").showModal();
}

const prefix=CONFIG.storagePrefix;
const backupKey=prefix+"backup24";
const fields=[...Object.values(STORAGE_KEYS),...["cooks","record","settings","journal"].map(k=>prefix+k)];
function snapshot(){
  const data={};
  for(const key of fields){const value=readRaw(key);if(value!==null)data[key.slice(prefix.length)]=JSON.parse(value)}
  return {game:"combo-kitchen",version:1,data};
}
function validSave(record){
  if(record?.game!=="combo-kitchen"||record.version!==1)throw Error("无法识别存档或版本");
  const data=record.data;
  const fail=()=>{throw Error("存档字段不完整或数值异常")};
  const num=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  if(!data||!num(data.drawCount,20)||data.drawCount<5||!num(data.record,20)||!num(data.upgrades,200000))fail();
  for(const k of ["cooks","roundScore","totalScore","drawsSinceUpgrade"])if(!num(data[k]))fail();
  for(const [k,find] of [["discoveredIngredients",getIngredient],["unlockedIngredients",getIngredient],["discoveredDishes",getRecipe]]){
    if(!Array.isArray(data[k])||!data[k].every(id=>find(id)))fail();
  }
  const dict=(obj,find,check=num)=>{
    if(!obj||typeof obj!=="object"||Array.isArray(obj)||!Object.entries(obj).every(([k,v])=>find(k)&&check(v)))fail();
  };
  dict(data.dishBonuses,getRecipe,v=>Number.isFinite(v)&&v>=0&&v<=100000);
  dict(data.firstAchieved,k=>k.startsWith("dish:")?getRecipe(k.slice(5)):k.startsWith("ingredient:")&&getIngredient(k.slice(11)));
  const j=data.journal;
  if(!j||![j.rounds,j.best,j.chain].every(v=>num(v))||j.rounds>data.cooks||!Array.isArray(j.reports)||j.reports.length>4)fail();
  if(j.flavors!==undefined&&(!Array.isArray(j.flavors)||j.flavors.length!==menus.length||!j.flavors.every(v=>num(v))))fail();
  if(j.nests!==undefined){
    if(!Array.isArray(j.nests)||j.nests.length!==3)fail();
    for(const pet of j.nests){
      if(![pet?.xp,pet?.dark,pet?.hits].every(x=>num(x))||!num(pet.left,3)||!pet.left)fail();
      if(typeof pet.wish!=="string"||!(/^f[0-6]$/.test(pet.wish)||pet.wish.startsWith("i")&&getIngredient(pet.wish.slice(1))))fail();
      if(!Array.isArray(pet.flavors)||pet.flavors.length!==menus.length||!pet.flavors.every(x=>num(x)))fail();
      dict(pet.meals,getRecipe);
      for(const [key,max] of Object.entries({joy:100,cursor:3,appetite:5,untilEvent:7,line:cravings.length-1,lastEvent:surprises.length-1,pending:surprises.length-1,saying:2})){
        if(pet[key]!==undefined&&!num(pet[key],max))fail();
      }
      if((pet.pending!==undefined&&pet.feeling===undefined)||pet.untilEvent===0||pet.feeling!==undefined&&(!Object.hasOwn(feelings,pet.feeling)||!num(pet.saying,2)))fail();
      if(pet.delta!==undefined&&(!Number.isInteger(pet.delta)||Math.abs(pet.delta)>12))fail();
      if(pet.receipt!==undefined){
        const r=pet.receipt;
        const validGift=g=>num(g?.kind,3)&&(g.kind!==0||getIngredient(g.id))&&(g.kind!==1||getRecipe(g.id));
        if(!validGift(r)||pet.joy===100)fail();
        if(r.extra!==undefined&&(!Array.isArray(r.extra)||r.extra.length>40||!r.extra.every(validGift)))fail();
        if(r.banquet!==undefined&&(typeof r.banquet!=="string"||r.banquet.length>90))fail();
      }
      if(pet.target!==undefined&&!num(pet.target,7))fail();
      if(pet.form!==undefined&&!num(pet.form,7))fail();
      if(pet.pinned!==undefined&&typeof pet.pinned!=="boolean")fail();
    }
  }
  dict(j.foods,getIngredient);dict(j.meals,getRecipe);
  if(!j.reports.every(x=>milestones.includes(x?.at)&&personas.some(a=>a[0]===x.title)))fail();
  if(data.settings&&["audio","fast"].some(k=>typeof data.settings[k]!=="boolean"))fail();
  return data;
}
function safeBackup(){
  try{const snap=snapshot();validSave(snap);localStorage.setItem(backupKey,JSON.stringify(snap))}catch{}
}
function replaceProgress(text){
  if(text.length>500000)throw Error("存档过大");
  const next=validSave(JSON.parse(text));
  if(!confirm("将恢复 "+next.cooks+" 锅、"+next.totalScore+" 分的存档。当前进度会先备份，继续吗？"))return;
  const old=snapshot();
  const apply=data=>fields.forEach(key=>{
    const k=key.slice(prefix.length);
    if(Object.hasOwn(data,k))localStorage.setItem(key,JSON.stringify(data[k]));
    else localStorage.removeItem(key);
  });
  try{
    localStorage.setItem(backupKey,JSON.stringify(old));
    apply(next);
  }catch(e){apply(old.data);throw e}
  location.reload();
}
function downloadURL(url,name){
  const a=document.createElement("a");a.href=url;a.download=name;
  document.body.append(a);a.click();a.remove();
}
async function copyText(text,field,status){
  try{await navigator.clipboard.writeText(text);status.textContent="已复制"}
  catch{field.focus();field.select();status.textContent="请长按已选文字复制"}
}
function bindSave(){
  ui("saveOpen").onclick=()=>{
    saveGame();
    const status=ui("saveNote");status.textContent="仅保存在此浏览器。换设备前请导出。";
    try{
      const record=snapshot();validSave(record);
      ui("saveData").value=JSON.stringify(record);
    }catch{ui("saveData").value="";status.textContent="此浏览器未能保存进度，请检查存储权限。"}
    ui("restore").disabled=!readRaw(backupKey);
    ui("saveDialog").showModal();
  };
  ui("export").onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:"application/json"}));
    downloadURL(url,"kitchen-"+state.cooks+".json");setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  ui("copySave").onclick=()=>copyText(ui("saveData").value,ui("saveData"),ui("saveNote"));
  const load=text=>{try{replaceProgress(text)}catch{ui("saveNote").textContent="未能导入。请检查存档版本、内容与浏览器存储权限。"}};
  ui("restore").onclick=()=>load(readRaw(backupKey));
  ui("import").onclick=()=>load(ui("saveData").value.trim());
  ui("filePick").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    if(f.size>500000){ui("saveNote").textContent="文件过大";return}
    const text=await f.text();ui("saveData").value=text;load(text);
  };
}

const gameURL="https://v587wxy.github.io/combo-kitchen/";
let posterFile=null,shareTitle="",posterToken=0;
const number=n=>Math.round(n).toLocaleString("zh-CN");
async function getSprite(plate){
  const el=document.createElement("i");
  el.className="dish-art sheet"+Math.floor(plate/16);
  document.body.append(el);
  const url=getComputedStyle(el).backgroundImage.slice(4,-1).replace(/^["']|["']$/g,"");
  el.remove();
  const img=new Image();img.src=url;await img.decode();return img;
}
async function makePoster(r,score,pet){
  const profile=!r,p=personality(),ready=state.cooks>=10&&log.rounds;
  const main=r||p.dish||getIngredient("egg");
  const title=pet?currentName():profile?(ready?p.title:"见习小厨师"):r.name;
  const desc=pet?pets[petIndex]+" · Lv."+(level+1)+" · 已满足 "+nest().hits+" 次心愿":profile?(ready?p.line:"厨房开张，欢迎来试菜！"):story(r);
  const badge=pet?"我的贪吃仓鼠":profile?"我的厨房人格":CONFIG.dishTiers[r.tier].name+"料理";
  const accent=profile?"#ffc477":r.accent;
  const bg={myth:"#371849",legend:"#692b17",epic:"#432346",rare:"#183657",gift:"#6c2346"}[main.tier]||"#42231c";
  const canvas=document.createElement("canvas");canvas.width=900;canvas.height=1320;
  const c=canvas.getContext("2d");
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const label=(s,y,size,color="#fff0c4",x=450,max=758,align="center")=>{
    c.textAlign=align;c.font="bold "+size+"px 'Microsoft YaHei',sans-serif";c.fillStyle=color;c.fillText(s,x,y,max);
  };
  rect(0,0,900,1320,bg);
  for(let i=0;i<900;i+=54)rect(i,0,26,1320,"#ffffff04");
  for(const d of [24,36]){c.lineWidth=d===24?6:2;c.strokeStyle=accent;c.strokeRect(d,d,900-2*d,1320-2*d)}
  label("暗 黑 料 理   /   连 击 厨 房",111,34,accent);
  label("✦    "+badge+"    ✦",196,40);
  c.beginPath();c.arc(450,416,188,0,7);c.fillStyle="#fff5dc17";c.fill();
  for(const [x,y,k] of [[190,326,10],[705,478,10],[640,276,6],[235,536,5]]){
    rect(x-3*k,y-k,7*k,2*k,accent);rect(x,y-4*k,k,8*k,accent);
  }
  if(pet){
    const id=activeForm(),key=id?"evo"+petIndex+id:"rank"+petIndex;
    const image=new Image();
    image.src=getComputedStyle(document.documentElement).getPropertyValue("--art"+key).trim().slice(5,-2);
    await image.decode();
    const w=image.naturalWidth/(id?4:3),h=image.naturalHeight/(id?1:2);
    c.imageSmoothingEnabled=false;
    c.drawImage(image,id?0:level%3*w,id?0:Math.floor(level/3)*h,w,h,258,224,384,384);
  }else{
  const image=await getSprite(main.plate),w=image.naturalWidth/4,h=image.naturalHeight/4;
  c.imageSmoothingEnabled=false;
  c.drawImage(image,main.plate%4*w,Math.floor(main.plate%16/4)*h,w,h,280,246,340,340);
  }
  label(title,693,76,accent);label(desc,762,32);
  rect(77,809,746,170,"#1c090e80");
  const pending=!profile&&state.phase==="showcase"&&showcaseKind==="dishes";
  const facts=pet?[["成长值",number(nest().xp)],["尝过料理",Object.keys(nest().meals).length+" 道"],["进化收集",totalForms()+"/24"]]:profile?[["本命料理",p.dish?.name||"待发现"],["最高单锅",number(log.best)],["累计出锅",state.cooks+" 锅"]]:
    [[score!=null?"本菜得分":"图鉴收集",score!=null?number(score):getCollectionCounts().total+"/268"],["最高单锅",number(pending?Math.max(log.best,state.currentResult.totalScore):log.best)],["累计出锅",(state.cooks+Number(pending))+" 锅"]];
  facts.forEach(([k,v],i)=>{label(k,867,26,"#ffddb7",201+i*249,217);label(v,936,42,accent,201+i*249,219)});
  label(pet?"你会养出哪种仓鼠？":"你会做出哪道菜？",1108,42,accent,94,460,"left");
  label("扫码开锅  ·  无需下载",1171,31,"#fff3d7",94,470,"left");
  label(pet?"3 只仓鼠 · 24 种终极形态":"268 项图鉴等你发现",1224,25,"#eac3a4",94,455,"left");
  const qr=qrcode(0,"M");qr.addData(gameURL);qr.make();
  const n=qr.getModuleCount(),k=Math.floor(241/(n+8)),side=(n+8)*k;
  rect(580,1016,side,side,"#fff");
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))rect(580+(j+4)*k,1016+(i+4)*k,k,k,"#100708");
  return {title,blob:await new Promise(resolve=>canvas.toBlob(resolve,"image/png"))};
}
async function openPoster(recipe=null,score=null,pet=false){
  clearHold();
  const token=++posterToken,box=ui("posterDialog"),note=ui("posterNote"),pic=ui("posterImage");
  if(!box.open)box.showModal();
  if(pic.src)URL.revokeObjectURL(pic.src);
  pic.removeAttribute("src");posterFile=null;
  shareTitle="连击厨房 · 你会做出哪道菜？";
  note.textContent="正在装盘…";
  ui("savePoster").disabled=ui("sendPoster").disabled=true;
  ui("posterLink").value=gameURL;
  ui("retryPoster").hidden=true;
  try{
    const data=await makePoster(recipe,score,pet);
    if(token!==posterToken||!box.open)return;
    shareTitle="连击厨房 · "+data.title;
    pic.src=URL.createObjectURL(data.blob);
    posterFile=typeof File==="function"?new File([data.blob],"kitchen.png",{type:"image/png"}):null;
    const supports=posterFile&&navigator.canShare?.({files:[posterFile]});
    ui("sendPoster").textContent=supports?"分享图片":"分享链接";
    ui("sendPoster").hidden=!navigator.share;
    ui("sendPoster").disabled=ui("savePoster").disabled=false;
    note.textContent="长按海报可保存，也可以复制游戏链接";
  }catch{
    note.textContent="图片暂时没加载成功，可重试或复制链接";
    ui("retryPoster").hidden=false;
    ui("retryPoster").onclick=()=>openPoster(recipe,score,pet);
  }
}
function bindSocial(){
  bindSave();
  for(const el of document.querySelectorAll("[data-dismiss]"))el.onclick=()=>el.closest("dialog").close();
  ui("chefOpen").onclick=openProfile;
  ui("chefShare").onclick=()=>openPoster();
  ui("roundShare").onclick=()=>{
    const d=state.currentDishes[0];if(d)openPoster(d.recipe,d.score);
  };
  ui("posterDialog").onclose=()=>{URL.revokeObjectURL(ui("posterImage").src);ui("posterImage").removeAttribute("src");posterFile=null};
  ui("copyLink").onclick=()=>copyText(gameURL,ui("posterLink"),ui("posterNote"));
  ui("savePoster").onclick=()=>downloadURL(ui("posterImage").src,"kitchen.png");
  ui("sendPoster").onclick=async()=>{
    const files=posterFile?[posterFile]:[];
    try{
      if(files.length&&navigator.canShare?.({files}))await navigator.share({files});
      else await navigator.share({title:shareTitle,text:shareTitle,url:gameURL});
    }catch(e){if(e.name!=="AbortError")ui("posterNote").textContent="此浏览器无法直接分享，请长按图片或复制链接"}
  };
  document.addEventListener("click",event=>{
    const b=event.target.closest("[data-poster]");
    if(b)openPoster(getRecipe(b.dataset.poster),b.dataset.score?Number(b.dataset.score):null);
  });
}

const menus=[
 ["随缘厨房","均衡","", "保持原有抽取概率"],
 ["肉食狂欢","肉香","luncheon bacon chicken beef sausage meatball","烤肉、肉丸和肉排"],
 ["深海捕捞","海味","shrimp fish crab scallop oyster naruto surimi","海鲜、寿司和鱼汤"],
 ["奶甜工坊","奶甜","egg cheese pumpkin carrot","布丁、烘蛋和芝士料理"],
 ["火辣厨房","香辣","spicy chili ginger beanpaste garlic","红油、麻辣和地狱料理"],
 ["绿色田园","清蔬","tomato cabbage potato scallion broccoli onion pea bamboo lotus aubergine","鲜蔬、炖菜和浓汤"],
 ["奇妙山珍","奇异","mushroom tofu enoki soy","菌菇、豆制品和幻想料理"]
].map(([name,tag,ids,hint])=>({name,tag,ids:ids.split(" ").filter(Boolean),hint}));
const notes=["暖暖的家常味","肉香扑鼻","鲜得冒泡","甜到摇尾巴","呼！好辣","好清爽","奇妙的味道"];
let plan=0;
function taste(r){
 const n=r.name;
 if(r.fallback||/暗黑|黑暗|松露|星夜|秘制/.test(n))return 6;
 if(/地狱|麻辣|红油|辣|红汤/.test(n))return 4;
 if(/布丁|奶油|芝士|糕|蜜烤|云顶杯|金苹果|奶香/.test(n))return 3;
 if(/海鲜|寿司|深海|渔港|海味|虾|蟹|鱼|扇贝|生蚝/.test(n))return 2;
 if(/鸡腿|鸡汤|炖鸡|炸鸡|培根|肉|火腿|香肠|牛排|烧烤|烤串/.test(n))return 1;
 if(/蔬|番茄|白菜|土豆|豌豆|竹笋|茄子|西兰花/.test(n))return 5;
 const part=r.ingredient||Object.keys(r.requirements||{})[0];
 return Math.max(0,menus.findIndex(m=>m.ids.includes(part)));
}
function tasteTag(r){return darkDish(r)?"黑暗":menus[taste(r)].tag}
function diet(){
 const counts=formTags.map((_,i)=>servings(nest(),i));
 const top=Math.max(0,...counts);
 if(!top)return "满足 "+nest().hits+" 次心愿";
 return "已尝 "+Object.keys(nest().meals).length+" 道 · 满足 "+nest().hits+" 次心愿<br>常吃风味 · "+formTags.filter((m,i)=>counts[i]===top).join(" / ")+"<br>"+formTags.map((m,i)=>m+" "+(counts[i]||0)).join("　");
}
function bindPantry(remember){
 const btn=ui("stock"),panel=ui("pantry");
 function refresh(){btn.textContent="备货 · "+menus[plan].name+"  ▸"}
 refresh();
 btn.onclick=()=>{
  if(state.locked)return;
  const pool=getUnlockedIngredients();
  ui("supply").innerHTML=menus.map((m,i)=>{
   const active=pool.filter(f=>m.ids.includes(f.id));
   const icons=active.slice(0,3).map(f=>'<i class="food-icon icon-'+(f.icon||f.id)+'"></i>').join("");
   return '<button data-plan="'+i+'" aria-pressed="'+(plan===i)+'" '+(i&&!active.length?'disabled':'')+'><b>'+ (plan===i?"✓ ":"")+m.name+'</b>'+icons+'<small>'+m.hint+'</small><small>'+(i?active.map(f=>f.name).join("、")||"待解锁":"所有已解锁食材")+'</small></button>'
  }).join("");
  panel.showModal();
 };
 ui("supply").onclick=e=>{
  const choice=e.target.closest("button[data-plan]");
  if(!choice||choice.disabled)return;
  plan=Number(choice.dataset.plan);remember();refresh();panel.close();
  showUnlockToast(menus[plan].name+" · "+(!state.cooks?"教学锅后生效":"下次抽卡生效"));
 };
}

const ranks=[
 [0,"小饭团","偷啃饭团"],[3,"小馋嘴","敲碗催饭"],[10,"腮帮收藏家","藏好瓜子"],
 [25,"大碗冠军","抱紧奖杯"],[60,"点心大王","偷吃奶油"],[120,"银河大胃王","一口吞星"]
];
const rankWidths=[37,39,42,44,46,48];
let level=0,joyUntil=0,feasting=false;
function updateHoney(message){
 const xp=nest().xp;
 level=levels.reduce((n,v,i)=>xp>=v?i:n,0);
 feedLabels();
 paintEvolution();
 const actor=ui("honeySprite");
 presentStage(actor,level);
 motionSheet(actor,level);
 actor.classList.toggle("motionReady",available(level));
 if(!activeForm())fetchMotion(level);
 if(!feasting&&nest().feeling)restReaction();
 const min=levels[level],name=currentName(),next=levels[level+1];
 ui("actors").style.setProperty("--petHeight",(rankWidths[level]*.91)+"cqw");
 ui("actors").style.setProperty("--petSize",rankWidths[level]+"%");
 ui("petInfo").innerHTML=(message||pets[petIndex]+" Lv."+(level+1)+" · "+name)+"<i></i>";
 ui("petInfo").style.setProperty("--fed",(next?(xp-min)/(next-min)*100:100)+"%");
 ui("pet").title=next?"成长 "+xp+"/"+next:"满级 · 成长 "+xp;
 ui("pet").setAttribute("aria-label",ui("pet").title+" · "+name+" · 查看"+pets[petIndex]+"的成长册");
}
function cheerCat(n){
 joyUntil=performance.now()+600;
 ui("mood").textContent=n>=3?"×"+n+" !":"♥";
}
function pose(chef,honey,mood){
 ui("chefSprite").dataset.frame=chef;
 const sprite=ui("honeySprite");
 if(honey!=="stage")sprite.classList.remove("acting","celebrate");
 sprite.dataset.frame=honey;
 ui("mood").hidden=!mood;
}
const pets=["蜂蜜","糯米","可可"];
let petIndex=0;
function bindPets(remember){
 const box=ui("petChoices");
 box.innerHTML=pets.map((name,i)=>'<button type="button" class="petChoice" data-pet="'+i+'"><i></i>'+name+'</button>').join("");
 function select(){
  for(const b of box.children)b.setAttribute("aria-pressed",Number(b.dataset.pet)===petIndex);
  ui("actors").dataset.pet=petIndex;
  ui("actors").dataset.growth=petIndex;
  box.parentElement.querySelectorAll(".stageCard.acting").forEach(b=>b.classList.remove("acting"));
  ui("islands").dataset.growth=petIndex;
  ui("petTitle").textContent=pets[petIndex]+"的成长册";
  updateHoney();
  if(ui("logbook").open)renderStages();
 }
 box.onclick=e=>{
  const b=e.target.closest(".petChoice");
  if(!b)return;
  petIndex=Number(b.dataset.pet);
  select();showFeeling();remember();
  document.dispatchEvent(new Event("petChanged"));
  resumeWishes();
 };
 select();
}
function darkDish(r){
 return r.fallback||r.id==="ultimate_dark"||r.id==="dark_cuisine"||/黑暗料理|暗黑料理/.test(r.name);
}
const biteFrames=[3,3,0,1,4,3,0,5];
async function feedHoney({dish:plate,hit,gain,banquet}){
 const prev=level;
 feasting=true;
 updateHoney();
 const flavor=darkDish(plate.recipe)?7:taste(plate.recipe);
 const f=feelings[nest().feeling];
 const response=hit?"吃到最爱":f[1];
 const actors=ui("actors"),fast=state.fastForward||state.skipCurrent;
 dom.potZone.classList.add("feast");
 try{
  ui("wishLabel").textContent="嗷呜，开动啦！";
  ui("wishTurns").textContent="嚼嚼嚼…";
  ui("mood").textContent="♥";
  pose(3,"stage",true);
  ui("honeySprite").classList.add("acting");
  if(plate&&!fast){
   actors.insertAdjacentHTML("beforeend",dishArtHtml(plate.recipe,"bite"));
   await sleepT(310);
  }
  pose(3,activeForm()?2:"stage",false);
  if(!fast)await sleepT(220);
  updateHoney(response+" +"+gain);
  if(!activeForm())await Promise.race([fetchMotion(level),new Promise(resolve=>setTimeout(resolve,900))]);
  if(banquet)await playBanquet(banquet,fast);
  else if(!activeForm())await playReaction(fast?420:920);
  else if(!fast){
   ui("mood").textContent=f[2];
   pose(flavor===4?1:0,biteFrames[flavor],true);
   await sleepT(300);
  }
  showFeeling();
  if(!fast)await sleepT(activeForm()&&flavor===7?1050:260);
  else await new Promise(resolve=>setTimeout(resolve,flavor===7?390:140));
 }finally{
  actors.querySelector(".bite")?.remove();

  dom.potZone.classList.remove("feast");
  feasting=false;
  showFeeling();
  if(prev!==level||newForm)celebrateStage();
  if(newForm||prev!==level)showUnlockToast(pets[petIndex]+"解锁了 · "+(newForm||currentName()));
  newForm="";
  updateHoney();
  dom.handHint.textContent=response+" +"+gain;
 }
}
// All rank art uses a 3 by 2 grid. Progress is always derived from individual XP.
function rankPosition(i){return (i%3)*50+"% "+Math.floor(i/3)*100+"%"}
function presentStage(el,i){
 el.dataset.stage=i;
 el.style.setProperty("--cell",rankPosition(i));
}


const cadence=[4600,3400,4100,4900,5200,5500];
function celebrateStage(){
 const sprite=ui("honeySprite");
 sprite.classList.remove("celebrate");
 void sprite.offsetWidth;
 sprite.classList.add("celebrate");
}
function renderStages(){
 renderEvolution();
 const box=ui("islands");
 preparePreview();
 box.innerHTML="<p>"+ui("pet").title+" · "+diet()+"</p>"+ranks.map(([n,name],i)=>
   '<button class="stageCard '+(i===level&&!activeForm()?'current':i>level?'future':'')+'" data-stage="'+i+'" style="--cell:'+rankPosition(i)+'">'+
   '<small>'+(i===level&&!activeForm()?'当前 · ':i<level?'已达成 · ':'')+levels[i]+' 成长</small><i></i><b>Lv.'+(i+1)+' '+stageInfo(i)[0]+'</b><span>'+stageInfo(i)[1]+'</span></button>').join("");
}
function startHoney(){
 showFeeling();
 updateHoney();
 const box=ui("islands");
 box.onclick=e=>{
  const card=e.target.closest(".stageCard");
  if(card)previewStage(card);
 };
 ui("pet").onclick=()=>{
  if(state.locked)return;
  renderStages();
  ui("logbook").showModal();
  ui("logbook").scrollTop=0;
 };
 const sprite=ui("honeySprite");
 sprite.addEventListener("animationend",event=>{
  if(event.animationName==="rankGlow")sprite.classList.remove("celebrate");
 });
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 let last="",tapUntil=0;
 sprite.addEventListener("click",()=>{
  if(state.locked||feasting||state.codexOpen||!dom.newShowcase.hidden)return;
  tapUntil=performance.now()+1150;
  ui("honeySprite").classList.remove("acting");
  last="";
 });

 setInterval(()=>{
  if(document.hidden||!ui("lobby").hidden||feasting||ui("logbook").open)return;
  const now=performance.now(),cook=state.phase==="cooking",happy=now<joyUntil;
  const chef=cook?[0,2,1,2][Math.floor(now/165)%4]:happy?3:now%4900<950?1:0;
  if(nest().feeling){ui("chefSprite").dataset.frame=ui("actors").dataset.reaction==="oops"?0:chef;return}
  const active=now<tapUntil||happy||cook||(!reduced.matches&&now%cadence[level]<860);
  const id=chef+"-"+active+"-"+happy;
  if(id!==last||sprite.dataset.frame!=="stage"){
   pose(chef,"stage",happy);
   sprite.classList.toggle("acting",active);
   last=id;
  }
 },80);
}

// Only the selected dish earns a bonus, even when several qualify.
function feastSteps(r){
 return r.tier==="epic"?1:["legend","myth"].includes(r.tier)?2:0;
}
function banquetBonus(p,recipe){
 const steps=feastSteps(recipe);
 if(!steps)return null;
 const gold=steps===2,myth=recipe.tier==="myth";
 const start=levels.reduce((a,v,i)=>p.xp>=v?i:a,0);
 const end=Math.min(levels.length-1,start+steps),up=end-start;
 const overflow=(steps-up)*100;
 p.xp+=levels[end]-levels[start]+overflow;
 const tier=myth?"神话":gold?"传说":"史诗";
 const label=tier+" · "+(up?"成长 ↑"+up+"级 ":"")+(overflow?"成长 +"+overflow+" ":"")+"幸福 ↑"+steps+"级";
 return {gold,steps,tier,label};
}
async function playBanquet(b,fast){
 const actors=ui("actors"),sprite=ui("honeySprite"),fx=document.createElement("div");
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const ms=fast?780:b.gold?2100:1650;
 actors.dataset.reaction="rest";
 actors.dataset.hit="yes";
 ui("wishLabel").textContent=b.tier+(b.gold?"盛宴！幸福到飞起！":"大餐！腮帮塞满啦！");
 ui("wishTurns").textContent=b.label;
 ui("mood").textContent=b.gold?"♛":"♥";
 fx.className="feastFx "+(b.gold?"gold":"purple");
 fx.setAttribute("aria-hidden","true");
 actors.append(fx);
 const animations=[];
 const frames=b.gold?[3,1,1,3,1]:[2,3,1,3,3];
 try{
  if(!reduced){
   const hops=b.gold?["scale(1,.87)","translateY(-15%) rotate(-9deg)","translateY(-9%) rotate(9deg)","scale(1.09,.9)","translateY(-10%)","none"]:
     ["scale(.94,1.05)","rotate(-9deg) scale(1.08)","rotate(9deg) scale(1.08)","scale(1.1,.92)","none"];
   animations.push(sprite.animate(hops.map(transform=>({transform})),{duration:ms,easing:"ease-in-out"}));
   for(let j=0;j<(b.gold?18:10);j++){
    const star=document.createElement("i");
    star.textContent=b.gold?["★","✧","✦"][j%3]:"♥";
    fx.append(star);
    const a=j*2.4,r=45+j%4*9;
    animations.push(star.animate([{opacity:0,transform:"scale(.3)"},{opacity:1,offset:.25},{opacity:0,transform:"translate("+Math.cos(a)*r+"px,"+(Math.sin(a)*r-34)+"px) rotate(50deg) scale(1.3)"}],{duration:ms*.65,delay:ms*.32*j/18,fill:"both"}));
   }
  }
  if(!activeForm())await playReaction(ms);
  else for(const frame of frames){
   pose(3,reduced?frames.at(-1):frame,true);
   await new Promise(resolve=>setTimeout(resolve,ms/frames.length));
  }
 }finally{
  for(const a of animations)a.cancel();
  fx.remove();
 }
}

const levels=[0,50,200,600,1500,3500];
const xpByTier={base:10,advanced:15,rare:24,epic:35,legend:60,myth:100,fallback:5};
const feedingModes=["手动投喂","心愿优先","成长优先","首次品尝","风味优先","追踪优先"];
let feedingMode=0,preferredTaste=3;
function legacyXP(cooks){
 const i=ranks.reduce((n,r,j)=>cooks>=r[0]?j:n,0);
 if(i===5)return levels[i];
 return levels[i]+Math.floor((levels[i+1]-levels[i])*(cooks-ranks[i][0])/(ranks[i+1][0]-ranks[i][0]));
}
function nest(){return log.nests[petIndex]}
function newWish(previous){
 // Three identical unlocked ingredients always form a dish.
 const pool=getUnlockedIngredients().filter(x=>x.rarity!=="legendary");
 const flavors=[...new Set(CONFIG.recipes.filter(r=>r.combo===3&&pool.some(x=>x.id===r.ingredient)).map(taste))];
 const choices=[...flavors.map(i=>"f"+i),...pool.map(x=>"i"+x.id)];
 const next=choices.filter(x=>x!==previous);
 const type=Math.random()<.7?"f":"i";
 const bag=next.filter(x=>x.startsWith(type));
 const items=bag.length?bag:next;
 return items[Math.floor(Math.random()*items.length)]||choices[0];
}
function wishName(key){return key[0]==="f"?menus[+key.slice(1)].tag:getIngredient(key.slice(1)).name}
function initNests(){
 if(!log.nests){
  log.nests=pets.map((_,i)=>({xp:i===petIndex?legacyXP(state.cooks):0,meals:{},flavors:menus.map(()=>0),dark:0,hits:0,left:3,wish:state.cooks?newWish():"iegg"}));
  // Pin migration to the previously selected hamster before a player can switch.
  try{localStorage.setItem(prefix+"journal",JSON.stringify(log))}catch{ui("storageNotice").hidden=false}
 }
}
function assess(d){
 const p=nest(),r=d.recipe,flavor=taste(r);
 const hit=p.wish[0]==="f"?!darkDish(r)&&flavor===+p.wish.slice(1):d.usedCards.some(c=>c.id===p.wish.slice(1));
 const first=!p.meals[r.id];
 const base=darkDish(r)?5:xpByTier[r.tier]||10;
 return {dish:d,flavor,hit,first,gain:Math.round(base*(10+(moodScore(p)>=80?2:0)+(hit?10:0)+(first?3:0))/10)};
}
function bestMeal(options,mode){
 const priority=o=>mode===1?o.hit:mode===3?o.first:mode===4?routeOf(o.dish.recipe)===preferredTaste:mode===5?(nest().target?routeOf(o.dish.recipe)===nest().target:o.hit):false;
 return options.slice().sort((a,b)=>Number(priority(b))-Number(priority(a))||b.gain-a.gain)[0];
}
function feedLabels(){
 const p=nest();
 bubble();
 ui("modeOpen").textContent=feedingMode===0?"手动 ▾":(feedingMode===5&&p.target?"★"+formTags[p.target]:feedingMode===4?menus[preferredTaste].tag:feedingModes[feedingMode].slice(0,2))+"优先 ▾";
}
function bindFeeding(remember,settings){
 initNests();
 if(Number.isInteger(settings?.mode)&&feedingModes[settings.mode])feedingMode=settings.mode;
 if(Number.isInteger(settings?.flavor)&&menus[settings.flavor])preferredTaste=settings.flavor;
 const mode=ui("feedPolicy"),flavor=ui("feedTaste");
 mode.innerHTML=feedingModes.map((m,i)=>'<option value="'+i+'">'+(i?"自动 · ":"")+m+'</option>').join("");
 flavor.innerHTML=menus.map((m,i)=>'<option value="'+i+'">'+m.tag+'</option>').join("");
 mode.value=feedingMode;flavor.value=preferredTaste;
 const refresh=()=>{flavor.hidden=mode.value!=="4"};
 mode.onchange=refresh;
 ui("modeOpen").onclick=()=>{
  if(state.locked)return;
  mode.value=feedingMode;flavor.value=preferredTaste;refresh();
  ui("policy").showModal();
 };
 ui("applyPolicy").onclick=()=>{
  feedingMode=+mode.value;preferredTaste=+flavor.value;
  remember();feedLabels();ui("policy").close();
 };
}
function chooseMeal(dishes){
 const options=dishes.map(assess);
 if(options.length===1||feedingMode||state.holdActive)return bestMeal(options,feedingMode||1);
 const dialog=ui("chooseMeal"),box=ui("mealOptions");
 clearHold();
 ui("mealWish").textContent=pets[petIndex]+"想吃"+wishName(nest().wish)+(nest().target?" · ★ "+formTags[nest().target]+" "+servings(nest(),nest().target)+"/10":" · 选一道投喂");
 box.innerHTML=options.map(({dish:d,gain,hit,first},i)=>
  '<button data-meal="'+i+'">'+dishArtHtml(d.recipe)+'<span>'+d.recipe.name+'<small>'+routeHint(d.recipe)+(hit?" · ♥ 心愿":"")+(first?" · 初尝":"")+(feastSteps(d.recipe)?" · 成长和幸福各升 "+feastSteps(d.recipe)+" 级":"")+'</small></span><b>+'+gain+'</b></button>').join("");
 return new Promise(resolve=>{
  dialog.oncancel=e=>e.preventDefault();
  dialog.onclick=e=>{
   const button=e.target.closest("[data-meal]");
   if(!button)return;
   const selected=button.dataset.meal==="once"?bestMeal(options,1):options[+button.dataset.meal];
   dialog.onclick=null;dialog.close();resolve(selected);
  };
  dialog.showModal();box.scrollTop=0;
 });
}
let mealNote="";
function acceptMeal(selection){
 const {dish,flavor,hit,gain,first}=selection;
 const index=state.currentDishes.indexOf(dish);
 dom.dishBoard.querySelectorAll(".dish-row")[index]?.classList.add("fed");
 mealNote=(hit?"吃到最爱":first?"初尝":"成长")+" +"+gain;
 const p=nest();
 recordFeeling(p,{dish,hit,first});
 const before=unlocked(p);
 selection.banquet=banquetBonus(p,dish.recipe);
 p.xp+=gain;
 countUp(p.meals,dish.recipe.id);
 p.flavors[flavor]++;
 if(darkDish(dish.recipe))p.dark++;
 grantWish(p);
 const bonus=selection.banquet;
 if(bonus){
  for(let i=0;i<bonus.steps;i++)grantWish(p,true);
  p.receipt.banquet=bonus.label;
  mealNote=bonus.label;
  p.feeling=bonus.gold?"golden":"epicure";
 }
 evolve(p,before);
 if(--p.left===0||hit){p.left=3;p.wish=newWish(p.wish)}
}

const forms=["银河大胃王","霸王肌肉鼠","深海泡泡鼠","奶油布丁鼠","火山爆辣鼠","森林精灵鼠","魔法炼金鼠","不可名状鼠"];
const formTags=[...menus.map(m=>m.tag),"黑暗"];
const requiredMeals=10;
let newForm="";
function servings(p,i){
 return i===7?p.dark:Math.max(0,p.flavors[i]-(i===6?p.dark:0));
}
function unlocked(p){
 if(p.xp<levels[5])return [];
 return forms.map((_,i)=>i).filter(i=>!i||servings(p,i)>=requiredMeals)
   .sort((a,b)=>servings(p,b)-servings(p,a)||a-b);
}
function activeForm(){
 const p=nest(),ids=unlocked(p);
 return ids.includes(p.form)?p.form:ids[0]||0;
}
function currentName(){return activeForm()?forms[activeForm()]:stageInfo(level)[0]}
function evolve(p,before){
 const ids=unlocked(p);
 if(!ids.length)return;
 const fresh=ids.filter(i=>!before.includes(i));
 if(!before.length||!before.includes(p.form))p.form=ids[0];
 if(ids.includes(p.target))p.target=0;
 if(fresh.length){
  if(before.length&&p.form===0&&!p.pinned)p.form=fresh[0];
  newForm=fresh[0]?forms[fresh[0]]:stageInfo(5)[0];
 }
}
function artwork(i){
 const key="evo"+petIndex+i;
 document.dispatchEvent(new CustomEvent("evoArt",{detail:key}));
 return "var(--art"+key+")";
}
function paintEvolution(){
 const el=ui("honeySprite"),i=activeForm();
 el.classList.toggle("evolved",!!i);
 if(!i)return;
 el.style.setProperty("--skin",artwork(i));
 // Align the floor of each original first frame with row 116.
 const floor=[[116,121,115,116,120,116,114],[120,115,118,120,116,116,120],[117,123,117,115,116,115,118]];
 el.style.setProperty("--lift",(116-floor[petIndex][i-1])*100/128+"%");
}
function routeOf(r){return darkDish(r)?7:taste(r)}
function routeHint(r){
 const i=routeOf(r);
 return (i&&i===nest().target?"★ ":"")+formTags[i];
}
function totalForms(){return log.nests.reduce((sum,p)=>sum+unlocked(p).length,0)}
function renderEvolution(){
 const p=nest(),ids=unlocked(p),current=activeForm(),box=ui("evolution");
 box.dataset.growth=petIndex;
 box.innerHTML='<h3>风味进化 · '+ids.length+'/8　·　总收集 '+totalForms()+'/24</h3><p>♥ 幸福 '+moodScore(p)+'/100 · 满足心愿 '+p.hits+' 次 · 下次送'+prizeLabels[nextPrize(p)]+'</p><p>'+Math.min(p.xp,levels[5])+' / 3500 成长 · 满级解锁「'+stageInfo(5)[0]+'」<br>每种风味累计喂满 10 道，满级后可自由换装。<br>首次进化由最常吃的达标风味决定，黑暗单独计算。</p><div class="branchGrid">'+forms.map((name,i)=>{
  const have=ids.includes(i),on=have&&current===i;
  const n=i?servings(p,i):p.xp,goal=i?requiredMeals:levels[5];
  return '<button class="branch" data-form="'+i+'" aria-pressed="'+on+'"><i style="'+(i?'--skin:'+artwork(i):'--skin:var(--rest)')+'"></i><b>'+(i?name:stageInfo(5)[0])+'</b><small>'+(on?'出场中':have?'点击出场':n>=goal?'等待满级':i?(p.target===i?'★':'')+formTags[i]+' '+n+'/10':'还差 '+(goal-n))+'</small><span style="--pct:'+Math.min(100,n/goal*100)+'%"></span></button>';
 }).join("")+'</div><p id="branchNote" aria-live="polite">点击已解锁形态出场，点击未解锁分支追踪</p><button id="sharePet">分享'+pets[petIndex]+'的成长卡</button>';
 ui("sharePet").onclick=()=>openPoster(null,null,true);
 if(p.target)targetNote();
 function targetNote(){
  const i=p.target;
  ui("branchNote").textContent=i?'★ '+forms[i]+' · 还差 '+Math.max(0,requiredMeals-servings(p,i))+' 道'+formTags[i]+'、'+Math.max(0,levels[5]-p.xp)+' 成长。'+(i===7?'试试'+['spicy','bacon','secret_sauce','beanpaste'].map(id=>getIngredient(id).name).join('、')+'。':'')+'再点取消追踪。':'已取消追踪';
 }
 box.onclick=e=>{
  const card=e.target.closest("[data-form]");
  if(!card)return;
  const i=+card.dataset.form;
  if(!ids.includes(i)){
   if(!i){ui("branchNote").textContent="任意料理均可 · 还差 "+(levels[5]-p.xp)+" 成长";return}
   p.target=p.target===i?0:i;
   saveGame();renderEvolution();targetNote();feedLabels();
   return;
  }
  p.form=i;p.pinned=true;saveGame();updateHoney();showFeeling();renderStages();celebrateStage();
 };
}

// Per-pet mood, dinner dialogue and encounters.
const feelings={
 epicure:[3,"超级满足","♥",0,["香得我捧住了脸！","把幸福塞满两边腮！","这口值得抱抱你！"]],
 golden:[1,"幸福升天","★",0,["好吃到飞起来啦！","我看见好多小星星！","把这锅写进鼠鼠史！"]],
 wow:[1,"惊喜","✦",12,["你怎么猜到的呀！","哇！是我许的愿！","这一口要记一辈子！"]],
 happy:[3,"满意","♥",9,["就是这个味儿～","嘿嘿，好幸福呀！","再来一小口嘛～"]],
 full:[5,"撑圆了","●",3,["腮帮子装不下啦！","这口先藏在左边～","嗝，肚肚变圆啦！"]],
 curious:[0,"好奇","？",1,["咦？没吃过这个耶！","不是我点的，也尝尝～","让我仔细嚼嚼…"]],
 hot:[4,"辣到冒烟","!!",-3,["呼呼，水在哪儿！","舌头着火啦！","快给我扇扇风！"]],
 fire:[4,"辣得过瘾","♥",10,["呼！就爱这个辣劲！","辣得耳朵都暖啦！","好辣好辣，再来！"]],
 bad:[0,"难吃","…",-6,["呜，和想的不一样…","能偷偷吐掉嘛？","这口有点难咽…"]],
 pout:[0,"小失落","？",-2,["咦，我点的不是这个…","小爪爪还在等呢…","下锅能听听我嘛？"]],
 dead:[5,"装死","× ×",-9,["我先躺一小会儿…","请把我埋进米堆里…","魂儿去散步啦…"]],
 trick:[5,"装死","× ×",3,["是我要的…但我倒了…","愿望实现，鼠鼠阵亡…","好奇心害了鼠…"]]
};
const cravings=["想吃@，拜托啦！","给我一口@嘛～","@！留给我好不好？","做梦都在嚼@呢！","小肚肚在喊@～","今天偏要吃@！","想把@藏进腮帮子！","闻到@了吗？好馋！"];
const surprises=[
 ["偷藏夜宵","悄悄把半颗瓜子塞进了围裙兜。","帮忙藏好","教它剥壳","嘘，这是我俩的秘密！","我会自己剥啦！"],
 ["汤勺滑梯","抱着汤勺想从锅沿滑下来。","伸手接住","铺好软垫，陪它练习","嘿嘿，接住我啦！","再滑一次我就会啦！"],
 ["迷你面团","把面团搓成了一只歪歪的小猫。","摆上餐桌","一起捏耳朵","我的作品上桌啦！","现在像小厨师啦！"],
 ["打嗝大赛","打了一个响嗝，捂着嘴看你。","陪它打个嗝","教它慢慢呼吸","嗝！你也会呀！","呼～肚肚舒服啦！"],
 ["围裙失踪","钻进了猫厨师的围裙，只露出两只耳朵。","假装找不到","请它当小助手","我藏得超级好！","小帮厨报到！"],
 ["胡须沾奶","顶着一圈奶泡，认真模仿猫厨师。","夸夸小胡子","教它打奶泡","喵呜，我像不像？","下次我来做奶盖！"]
];
const randomIndex=n=>Math.floor(Math.random()*n);
function choiceExcept(n,last){return last==null?randomIndex(n):(last+1+randomIndex(n-1))%n}
function moodScore(p){return p.joy??60}
function changeJoy(p,n){
 const before=moodScore(p);
 p.joy=Math.min(100,Math.max(0,before+n));
 return p.joy-before;
}
function recordFeeling(p,{dish,hit,first}){
 const r=dish.recipe;
 const kind=darkDish(r)?(hit?"trick":"dead"):taste(r)===4?(hit?"fire":"hot"):
  hit?(first||["legend","myth"].includes(r.tier)?"wow":"happy"):
  p.left===1?"bad":first?"curious":dish.usedCards.length>=5?"full":"pout";
 p.feeling=kind;
 p.saying=randomIndex(feelings[kind][4].length);
 const gain=feelings[kind][3];
 p.delta=changeJoy(p,p.appetite?Math.max(10,gain):gain);
 if(p.appetite)p.appetite--;
 p.line=choiceExcept(cravings.length,p.line);
 p.untilEvent=(p.untilEvent??(4+randomIndex(4)))-1;
 if(!p.untilEvent){
  p.pending=choiceExcept(surprises.length,p.lastEvent);
  p.untilEvent=4+randomIndex(4);
 }
}
function bubble(){
 const p=nest(),f=feelings[p.feeling],heart=ui("happiness");
 heart.textContent="♥ 幸福 "+moodScore(p)+"/100"+(f&&p.delta?"  "+(p.delta>0?"+":"")+p.delta:"");
 ui("appetite").hidden=!p.appetite;
 ui("appetite").textContent="胃口大开 · 剩 "+p.appetite+" 次";
 const food=wishName(p.wish)+(p.wish[0]==="f"?"料理":"");
 ui("wishLabel").textContent=f?f[1]+" · "+f[4][p.saying]:cravings[p.line??petIndex].replace("@",food);
 ui("wishTurns").textContent=f?"下一锅想吃 "+food+" · "+p.left+"锅": "心愿还剩 "+p.left+" 锅";
}
function showFeeling(){
 const p=nest(),f=feelings[p.feeling],a=ui("actors");
 delete a.dataset.reaction;
 delete a.dataset.hit;delete a.dataset.feeling;
 ui("honeySprite").classList.remove("acting","reactionFrame");
 if(!f){pose(0,"stage",false);bubble();return}
 a.dataset.feeling=p.feeling;
 a.dataset.reaction=f[1]==="装死"?"oops":"rest";
 a.dataset.hit=f[3]>0?"yes":"no";
 ui("mood").textContent=f[2];
 pose(0,f[0],true);
 restReaction();
 bubble();
}
function beginFeeding(){
 const p=nest();
 delete p.feeling;delete p.delta;delete p.saying;
 showFeeling();
}
async function encounter(){
 const p=nest();
 if(p.pending==null)return;
 clearHold();
 const id=p.pending,item=surprises[id],box=ui("encounter");
 const bonus=12+level*4;
 ui("eventName").textContent=item[0];
 ui("eventText").textContent=pets[petIndex]+item[1];
 const buttons=box.querySelectorAll("button");
 buttons[0].textContent=item[2]+" · 幸福 +"+Math.min(12,100-moodScore(p));
 buttons[1].textContent=item[3]+" · 成长 +"+bonus;

 const pick=await new Promise(resolve=>{
  function decide(i){box.onclick=null;box.close();resolve(i)}
  box.oncancel=e=>e.preventDefault();
  box.onclick=e=>{const b=e.target.closest("button");if(b&&!b.disabled)decide(Number(b===buttons[1]))};
  box.showModal();
 });
 p.lastEvent=id;delete p.pending;
 const before=unlocked(p),prev=level;
 if(pick){p.xp+=bonus;evolve(p,before);p.delta=0}
 else {p.delta=changeJoy(p,12);grantWish(p);evolve(p,before)}
 saveGame();updateHoney();
 if(prev!==level||newForm){celebrateStage();showUnlockToast("解锁 · "+(newForm||currentName()));newForm=""}
 mealNote+=" · "+(pick?"成长 +"+bonus:p.receipt?"幸福满啦":"幸福 +"+p.delta);
 ui("wishLabel").textContent=feelings[p.feeling][1]+" · "+item[4+pick];
}

// A receipt only describes an already granted prize. Dismissing never pays twice.
const prizeLabels=["新食材","新菜谱","胃口大开","成长大礼包"];
function nextPrize(p){
 for(let i=0;i<4;i++){
  const k=((p.cursor??0)+i)%4;
  if(k===0&&!pickLockedIngredientForUnlock())continue;
  if(k===1&&!CONFIG.recipes.some(r=>!r.gift&&!state.discoveredDishes.has(r.id)))continue;
  if(k===2&&p.appetite)continue;
  return k;
 }
}
function grantWish(p,bonus=false){
 if(!bonus&&(moodScore(p)<100||p.receipt))return;
 const k=nextPrize(p);
 if(!bonus){p.joy=0;p.delta=0}
 p.hits++;
 p.cursor=(k+1)%4;
 const prize={kind:k};
 if(p.receipt)(p.receipt.extra??=[]).push(prize);
 else p.receipt=prize;
 if(k===0){
  const x=pickLockedIngredientForUnlock();
  state.unlockedIngredients.add(x.id);
  state.discoveredIngredients.add(x.id);
  markFirstAchieved("ingredient",x.id);
  prize.id=x.id;
 }else if(k===1){
  const pool=CONFIG.recipes.filter(r=>!r.gift&&!state.discoveredDishes.has(r.id));
  const rare=pool.filter(r=>["rare","epic","legend","myth"].includes(r.tier));
  const bag=rare.length?rare:pool,r=bag[randomIndex(bag.length)];
  state.discoveredDishes.add(r.id);
  markFirstAchieved("dish",r.id);
  prize.id=r.id;
 }else if(k===2)p.appetite=5;
 else p.xp+=100;
}
async function showWishPrize(){
 const p=nest();
 if(!p.receipt)return;
 clearHold();
 const box=ui("wishPrize"),{kind,id}=p.receipt;
 const x=kind===0?getIngredient(id):kind===1?getRecipe(id):null;

 const prizes=[p.receipt,...(p.receipt.extra||[])];
 ui("prizeRecord").textContent="满足心愿 +"+prizes.length+" · 累计 "+p.hits+" 次";
 const many=prizes.length>1;
 for(const key of ["prizeIcon","prizeTitle","prizeDesc"])ui(key).hidden=many;
 ui("prizeList").replaceChildren();
 if(many){
  for(const r of prizes){
   const row=document.createElement("div");
   row.textContent=["新食材 · "+(r.kind===0?getIngredient(r.id).name:""),"新菜谱 · "+(r.kind===1?getRecipe(r.id).name:""),"胃口大开 · 5 次投喂每次幸福至少 +10","成长大礼包 · 成长 +100"][r.kind];
   ui("prizeList").append(row);
  }
 }
 ui("prizeCount").textContent=p.receipt.banquet?pets[petIndex]+"的盛宴大奖":pets[petIndex]+"的幸福满啦！";
 ui("wishPrize").querySelector("small").textContent=p.receipt.banquet||"♥ 幸福 100 / 100 ♥";
 ui("prizeIcon").innerHTML=kind===0?'<i class="food-icon icon-'+(x.icon||x.id)+'"></i>':kind===1?dishArtHtml(x):kind===2?"🍴":"✦";
 ui("prizeTitle").textContent=prizeLabels[kind]+(x?" · "+x.name:"");
 ui("prizeDesc").textContent=["已收进图鉴，以后抽卡就能抽到啦！","已经收进菜肴图鉴，快去看看吧！","接下来 5 次投喂，每次至少增加 10 点幸福，黑暗料理也算！","成长 +100，离下一次进化更近啦！"][kind];
 ui("prizeNext").textContent="幸福 "+moodScore(p)+"/100 · 下次满 100 送"+prizeLabels[nextPrize(p)];
 await new Promise(resolve=>{box.onclose=resolve;box.showModal()});
 delete p.receipt;
 saveGame();bubble();
}
async function finishWishes(){
 await showWishPrize();
 await encounter();
 await showWishPrize();
}
async function resumeWishes(){
 const p=nest();
 if(moodScore(p)<100&&!p.receipt&&p.pending==null)return;
 state.locked=true;
 try{
  if(moodScore(p)>=100&&!p.receipt){
   const before=unlocked(p);
   grantWish(p);evolve(p,before);newForm="";
   saveGame();updateHud();updateHoney();
  }
  await finishWishes();
  if(ui("logbook").open)renderStages();
 }finally{state.locked=false;updateDrawButton()}
}

const stageStories=[
 ranks.map(([,name,action])=>[name,action]),
 [["豌豆小芽","轻嗅豆荚"],["雨靴园丁","洒水浇苗"],["草莓采摘员","偷尝草莓"],["雏菊花匠","捧花眨眼"],["紫藤花仙","挥动蝶翼"],["春庭守护者","唤醒莲花"]],
 [["曲奇小团","偷咬曲奇"],["面点学徒","面粉喷嚏"],["奶油小厨","搅打奶油"],["糖果巧匠","转动糖杖"],["松露魔术师","巧克力杂耍"],["巧克力大帝","献上皇冠蛋糕"]]
];
const stageInfo=i=>stageStories[petIndex][i];
const motionKey=i=>"rx"+petIndex+i;
const moodRows={hot:0,fire:0,bad:1,pout:1,dead:2,trick:2,happy:3,full:3,curious:3,wow:3,epicure:4,golden:4};
const reducedMotion=matchMedia("(prefers-reduced-motion:reduce)");
const cachedMotions=new Set();
function available(i){
 return typeof loadMotion!=="function"||cachedMotions.has(motionKey(i));
}
function fetchMotion(i){
 if(available(i))return Promise.resolve(true);
 const key=motionKey(i);
 return loadMotion(key).then(ok=>{
  if(ok)cachedMotions.add(key);
  if(ok&&motionKey(level)===key){
   ui("honeySprite").classList.add("motionReady");
   if(nest().feeling&&!feasting)restReaction();
  }
  return ok;
 });
}
function motionSheet(node,i){
 node.style.setProperty("--frames","var(--art"+motionKey(i)+")");
 node.style.setProperty("--sheetHeight",petIndex?"600%":"500%");
}
function motionFrame(node,row,frame){
 node.dataset.strip=row;
 node.style.setProperty("--strip",100*row/(petIndex?5:4)+"%");
 node.style.setProperty("--step",100*frame/3+"%");
 node.classList.add("reactionFrame");
}
function restReaction(){
 const sprite=ui("honeySprite"),kind=nest().feeling;
 sprite.classList.remove("reactionFrame");
 if(!kind||activeForm())return;
 if(!available(level)){pose(0,"stage",true);return}
 motionSheet(sprite,level);
 motionFrame(sprite,moodRows[kind],3);
}
async function playReaction(ms){
 const sprite=ui("honeySprite"),p=nest();
 if(!available(level)){pose(3,"stage",true);return}
 motionSheet(sprite,level);
 const a=ui("actors");
 a.dataset.reaction=["dead","trick"].includes(p.feeling)?"oops":"rest";
 a.dataset.hit=feelings[p.feeling][3]>0?"yes":"no";
 pose(a.dataset.reaction==="oops"?0:3,0,true);
 ui("mood").textContent=feelings[p.feeling][2];
 for(let frame=0;frame<4;frame++){
  motionFrame(sprite,moodRows[p.feeling],reducedMotion.matches?3:frame);
  await new Promise(resolve=>setTimeout(resolve,ms/4));
 }
}
let demoRow=5,previewId=0;
function preparePreview(){
 previewId++;
 const bar=ui("tryMood");
 bar.removeAttribute("aria-busy");
 bar.innerHTML=["辣","难吃","装死","满意","超级满意","待机"].map((name,i)=>'<button type="button" data-row="'+i+'" aria-pressed="'+(i===demoRow)+'">'+name+'</button>').join("");
 bar.onclick=e=>{
  const btn=e.target.closest("[data-row]");
  if(!btn)return;
  demoRow=Number(btn.dataset.row);
  for(const b of bar.children)b.setAttribute("aria-pressed",b===btn);
  previewStage();
 };
}
async function previewStage(card){
 const id=++previewId,bar=ui("tryMood");
 const rows=Array.from(ui("islands").querySelectorAll(".stageCard"));
 const targets=card?[card]:rows;
 for(const b of rows){
  b.classList.remove("acting");
  b.querySelector("i").classList.remove("reactionFrame");
 }
 bar.removeAttribute("aria-busy");
 if(petIndex||demoRow!==5){
  bar.setAttribute("aria-busy","true");
  await Promise.all(targets.map(b=>fetchMotion(+b.dataset.stage)));
  if(id!==previewId)return;
  bar.removeAttribute("aria-busy");
 }
 for(const b of targets)previewOne(b,id);
}
async function previewOne(card,id){
 const index=+card.dataset.stage,node=card.querySelector("i");
 if(!petIndex&&demoRow===5){
  card.classList.add("acting");
 }else{
  if(!available(index)||id!==previewId)return;
  motionSheet(node,index);
  for(let f=0;f<4;f++){
   if(id!==previewId)return;
   motionFrame(node,demoRow,reducedMotion.matches?3:f);
   await new Promise(resolve=>setTimeout(resolve,220));
  }
 }
 setTimeout(()=>{if(id===previewId){card.classList.remove("acting");node.classList.remove("reactionFrame")}},950);
}

let readyArt,loadMotion;
// Resolve styles relative to index.html so this also works in a Pages project subdirectory.
function watchArt(){
  const paths={"0":"assets/style-sample-53dbbedacf.webp","1":"assets/menu1-16dd7a6aab.webp","2":"assets/menu2-b2b0ee0e67.webp","3":"assets/menu3-21e92b4781.webp","4":"assets/menu4-74cc36224c.webp","5":"assets/menu5-c28f179cf2.webp","6":"assets/menu6-39cd73ff86.webp","7":"assets/menu7-62893bbcdd.webp","8":"assets/menu8-13adace846.webp","9":"assets/menu9-44c507f206.webp","10":"assets/menu10-d055f9ed16.webp","11":"assets/menu11-3f70781c54.webp","12":"assets/menu12-720745cf65.webp","13":"assets/menu13-3bb9999faa.webp","14":"assets/menu14-0cdd72c7ed.webp","15":"assets/menu15-6c955f4afc.webp","16":"assets/menu16-f830cb85d3.webp","kitchen":"assets/kitchen-8291eee4b5.webp","hall":"assets/hall-d6f54eed31.webp","stage":"assets/stage-16e333f9a4.webp","chef":"assets/chef-b83eb554e8.webp","honey":"assets/honey-99a21ea9ac.webp","mochi":"assets/mochi-2b678deb31.webp","cocoa":"assets/cocoa-19b1bd83f3.webp","oops":"assets/oops-17b48dfddb.webp","rank0":"assets/rank0-20c4a16813.webp","act0":"assets/act0-04cc327262.webp","rank1":"assets/rank1-ac304c9816.webp","rank2":"assets/rank2-bd76f013cc.webp","rx00":"assets/rx00-e05bc82d8b.webp","rx01":"assets/rx01-1ca80d0d9e.webp","rx02":"assets/rx02-c206cd0528.webp","rx03":"assets/rx03-a04d114f56.webp","rx04":"assets/rx04-60b5185df0.webp","rx05":"assets/rx05-1cec87c893.webp","rx10":"assets/rx10-321a7e549c.webp","rx11":"assets/rx11-9b1947dbed.webp","rx12":"assets/rx12-23d372225c.webp","rx13":"assets/rx13-b7d23b125b.webp","rx14":"assets/rx14-ca33a00bd4.webp","rx15":"assets/rx15-0cf6ad3a3d.webp","rx20":"assets/rx20-025ba50319.webp","rx21":"assets/rx21-4da1abb43d.webp","rx22":"assets/rx22-76bbbdd15b.webp","rx23":"assets/rx23-1a00d6780b.webp","rx24":"assets/rx24-063e8e6622.webp","rx25":"assets/rx25-b57f0f4a7b.webp","book":"assets/book-3b25fcebf2.webp","evo01":"assets/honey-meat-f57e63b9b1.webp","evo02":"assets/honey-sea-6a1243ff89.webp","evo03":"assets/honey-sweet-bd72f3bf49.webp","evo04":"assets/honey-chili-296845a447.webp","evo05":"assets/honey-garden-e263b731c3.webp","evo06":"assets/honey-magic-14904277a1.webp","evo07":"assets/honey-dark-af8dd9ace0.webp","evo11":"assets/mochi-meat-161ec747f8.webp","evo12":"assets/mochi-sea-410731f108.webp","evo13":"assets/mochi-sweet-f11bcbf4aa.webp","evo14":"assets/mochi-chili-bc91f951d4.webp","evo15":"assets/mochi-garden-74cdeeb19e.webp","evo16":"assets/mochi-magic-080ecc0364.webp","evo17":"assets/mochi-dark-6ffd683f56.webp","evo21":"assets/cocoa-meat-4a5a9ada37.webp","evo22":"assets/cocoa-sea-2e75612e1a.webp","evo23":"assets/cocoa-sweet-8b963f8d77.webp","evo24":"assets/cocoa-chili-e34e2aa0ce.webp","evo25":"assets/cocoa-garden-b402d416e3.webp","evo26":"assets/cocoa-magic-a883a78db7.webp","evo27":"assets/cocoa-dark-36eeb01b36.webp"};
  const requests=new Map(),failed=new Set(),retry=ui("assetRetry");
  function probe(key,again=false){
    key=String(key);
    if(!paths[key])return Promise.resolve(false);
    if(!again&&requests.has(key))return requests.get(key);
    const image=new Image(),url=paths[key]+(again?"?retry="+Date.now():"");
    image.src=url;
    const task=image.decode().then(()=>{
      if(again)document.documentElement.style.setProperty("--art"+key,'url("'+url+'")');
      failed.delete(key);retry.hidden=!failed.size;
      if(again&&key===motionKey(level))fetchMotion(level);
      return true;
    }).catch(()=>{failed.add(key);retry.hidden=false;return false});
    requests.set(key,task);
    return task;
  }
  loadMotion=key=>probe(key);
  const essentials=()=>[...new Set(["chef","stage","kitchen","rank"+petIndex,...(petIndex?[]:["act0"]),motionKey(level),
    ...(activeForm()?[["honey","mochi","cocoa"][petIndex]]:[]),"book",...getUnlockedIngredients().map(x=>Math.floor(x.plate/16)),
    ...(activeForm()?["evo"+petIndex+activeForm()]:[]),...(["dead","trick"].includes(nest().feeling)?["oops"]:[])])];
  const warm=()=>essentials().map(key=>probe(key,failed.has(String(key))));
  let busy=false;
  readyArt=async()=>{
    if(busy)return false;
    busy=true;
    const btn=ui("enterKitchen");
    const status=ui("summary"),previous=status.textContent;
    btn.disabled=true;status.textContent="备菜中…";
    let timer;
    try{
      const ok=await Promise.race([Promise.all(warm()).then(a=>a.every(Boolean)),new Promise(resolve=>timer=setTimeout(()=>resolve(false),12000))]);
      status.textContent=ok?previous:"素材加载失败，请再点一次开锅喂仓鼠";
      if(ok){["oops",0,1,2].forEach(k=>probe(k));return ui("sheet").hidden&&!document.querySelector("dialog[open]")}
      for(const k of essentials())if(!failed.has(String(k)))requests.delete(String(k));
      return false;
    }finally{clearTimeout(timer);busy=false;btn.disabled=false}
  };
  warm();fetchMotion(level);
  document.addEventListener("petChanged",()=>{warm();probe("oops")});
  retry.onclick=()=>failed.forEach(key=>probe(key,true));
  document.addEventListener("evoArt",e=>probe(e.detail));
  probe("hall");
  const scan=node=>{
    if(node.nodeType!==1)return;
    if(node.matches(".plate,.food-icon,.icon-book"))check(node);
    node.querySelectorAll(".plate,.food-icon,.icon-book").forEach(check);
  };
  const iconIds=new Map(CONFIG.ingredients.map(x=>["icon-"+x.icon,Math.floor(x.plate/16)]));
  function check(node){
    for(const cls of node.classList){
      if(/^sheet\d+$/.test(cls))probe(cls.slice(5));
      if(iconIds.has(cls))probe(iconIds.get(cls));
      if(cls==="icon-book"&&ui("lobby").hidden)probe("book");
    }
  }
  new MutationObserver(events=>events.forEach(e=>e.addedNodes.forEach(scan))).observe(dom.game,{childList:true,subtree:true});
  ui("pet").addEventListener("click",()=>["rank0","rank1","rank2","act0"].forEach(k=>probe(k)));
}

  function init() {
    bindSocial();
    bindGallery();
    loadGame();
    syncCssTiming();
    syncFastButton();
    syncSoundButton();
    updateHud();
    updateDrawButton();
    setPhase("ready");
    dom.potScene.classList.remove("is-lid-closed");
    setPotStatus(state.totalScore ? "食材就绪，点击抽卡" : "点击抽卡，准备第一锅");
    renderEmptyHand("idle");
    dom.handHint.textContent = state.totalScore?"等待抽卡":"同种食材集齐 3 份有奖";
    dom.codexOverlay.hidden = true;
    dom.debugPanel.hidden = true;
    dom.newShowcase.hidden = true;
    dom.skipBtn.hidden = true;
    bindEvents();
    bindKitchen();watchArt();startHoney();

    window.FOOD_INC = Object.freeze({
      CONFIG,
      state,
      matchBestDishes,
      buildRecipeEvaluationTable,
      saveGame,
      loadGame,
      startDrawStep,
      startCookStep,
      confirmNewShowcase,
      resetGame,
      renderCodex,
      openCodex,
      closeCodex,
      getLegendaryRate,
      getLegendaryIntervalLabel,
      nextUnlockThreshold,
      performAutoUnlock
    });
  }

  init();
})();

