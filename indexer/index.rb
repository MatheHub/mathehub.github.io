#!/usr/bin/env ruby
# encoding: utf-8
#
# Mathe Hub – indicizzatore dei file pubblici dei siti dei corsi.
#
# Legge data/sources.json, visita le pagine dei corsi (e le cartelle Polybox pubbliche
# che vi sono linkate) e scrive data/index.json con:
#   - i file trovati (titolo, indirizzo, categoria, prima volta visto)
#   - le scadenze delle serie, quando il sito le indica
#   - i paragrafi del sito che parlano del bonus
# Usa solo la libreria standard di Ruby. Gira ogni poche ore con GitHub Actions.

require 'net/http'
require 'uri'
require 'json'
require 'cgi'
require 'time'

Encoding.default_external = 'UTF-8'
ENV['TZ'] = 'Europe/Zurich'
ROOT = File.expand_path('..', __dir__)
SRC = JSON.parse(File.read(File.join(ROOT, 'data', 'sources.json')))
OUT = File.join(ROOT, 'data', 'index.json')
PREV = (JSON.parse(File.read(OUT)) rescue {})
UA = 'MatheHub-indexer/1.0 (+https://github.com/wsdvvkfjjs-code/mathe-hub)'
NOW = Time.now.utc.iso8601
FILE_EXT = /\.(pdf|zip|ipynb|py|m|jl|r|tex|txt|djvu|ps|mp4|csv)(\?|#|\z)/i
GENERIC = /\A(polybox|download|pdf|link|here|hier|qui|submit|abgabe|upload|[\W\d]{0,2})\z/i
SERIES_LABEL = /\A(serie|set|sheet|blatt|übung|uebung|exercise sheet|problem set|assignment|aufgabenblatt|a)\s*(\d{1,2})\z/i
MONTHS = { 'jan' => 1, 'feb' => 2, 'mar' => 3, 'apr' => 4, 'may' => 5, 'mai' => 5, 'jun' => 6, 'jul' => 7, 'aug' => 8,
           'sep' => 9, 'oct' => 10, 'okt' => 10, 'nov' => 11, 'dec' => 12, 'dez' => 12 }.freeze

def http(url, method: 'GET', headers: {}, auth: nil, limit: 5)
  uri = URI(url)
  Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == 'https', open_timeout: 15, read_timeout: 30) do |h|
    req = (method == 'PROPFIND' ? Net::HTTP::Propfind : Net::HTTP::Get).new(uri)
    req['User-Agent'] = UA
    headers.each { |k, v| req[k] = v }
    req.basic_auth(*auth) if auth
    res = h.request(req)
    if res.is_a?(Net::HTTPRedirection) && limit.positive?
      return http(URI.join(url, res['location']).to_s, method: method, headers: headers, auth: auth, limit: limit - 1)
    end
    [res.code.to_i, (res.body || '').dup.force_encoding('UTF-8').scrub('?')]
  end
end

ENT = { "auml" => "ä", "ouml" => "ö", "uuml" => "ü", "Auml" => "Ä", "Ouml" => "Ö", "Uuml" => "Ü", "szlig" => "ß", "eacute" => "é", "egrave" => "è", "agrave" => "à", "nbsp" => " ", "ndash" => "–", "mdash" => "—", "rsquo" => "’", "lsquo" => "‘", "laquo" => "«", "raquo" => "»", "ldquo" => "“", "rdquo" => "”", "hellip" => "…" }.freeze

def clean(s)
  CGI.unescapeHTML(s.to_s.gsub(/&([A-Za-z]+);/) { ENT[$1] || $& }).gsub(/[[:space:]]+/, ' ').strip
end

# ---------- Categorie ----------
def category(text, url, heading, colhead)
  s = [text, colhead, File.basename(URI(url).path.to_s)].join(' ').downcase
  ctx = "#{s} #{heading}".downcase
  return 'submit' if url =~ /sam-?up/i || text =~ /\A(submit|abgabe|upload)\z/i
  return 'solutions' if s =~ /solution|lösung|loesung|musterl|\bsol\d*\b|\As\d+\b/ || (colhead.to_s =~ /solution|lösung/i)
  return 'exams' if ctx =~ /exam|prüfung|pruefung|klausur|mock|probeprüfung/
  return 'series' if s =~ /serie|sheet|problem set|\bset \d|assignment|aufgabe|blatt|exercise|übung|\Aa\d+\b/
  return 'notes' if ctx =~ /lect|notes|skript|script|vorlesung|chapter|chp|kapitel|slides|folien|summary|diary|zusammenfassung|stein/
  return 'series' if heading.to_s =~ /exercise|serie|übung/i
  'other'
end

# ---------- Date ----------
def due_from(text, year, kind, time)
  t = text.to_s
  d = m = nil
  if (x = t.match(/(\d{1,2})\.(\d{1,2})\./)) then d, m = x[1].to_i, x[2].to_i
  elsif (x = t.match(/([A-Za-zä]{3})[a-zä]*\.?\s+(\d{1,2})\b/)) && MONTHS[x[1].downcase] then m, d = MONTHS[x[1].downcase], x[2].to_i
  elsif (x = t.match(/\b(\d{1,2})\s+([A-Za-zä]{3})/)) && MONTHS[x[2].downcase] then d, m = x[1].to_i, MONTHS[x[2].downcase]
  end
  return nil unless d && m
  y = (kind == 'HS' && m < 8) ? year + 1 : year
  format('%04d-%02d-%02dT%s', y, m, d, time)
end

def time_from_header(h)
  x = h.to_s.match(/(\d{1,2})[:.](\d{2})\s*(am|pm)?/i) or return nil
  hh = x[1].to_i
  hh += 12 if x[3]&.downcase == 'pm' && hh < 12
  format('%02d:%s', hh, x[2])
end

# ---------- Pagina HTML ----------
def parse_page(html, base)
  links = []
  blocks = []
  rows = []
  submits = {}
  heading = ''
  in_h = false
  htext = +''
  block = +''
  tables = []
  cur_a = nil
  html = html.gsub(/<(script|style)\b.*?<\/\1>|<!--.*?-->/mi, ' ')

  close_cell = lambda do |tb|
    next unless tb && tb[:cell]
    tb[:row] << clean(tb[:cell])
    tb[:cell] = nil
  end
  finish_row = lambda do |tb|
    next unless tb
    close_cell.call(tb)
    unless tb[:row].empty?
      header = tb[:th] || (tb[:head].empty? && tb[:rowlinks].empty? && tb[:row].all? { |c| c.length < 40 })
      if header && tb[:head].empty?
        tb[:head] = tb[:row]
      else
        label = tb[:row].find { |c| c =~ SERIES_LABEL } || tb[:row].find { |c| c =~ /[[:alpha:]]{3}/ && c !~ GENERIC && c.length < 60 }
        due_i = tb[:head].index { |hd| hd =~ /due|abgabe|deadline|fällig|frist/i }
        due = due_i && tb[:row][due_i]
        tb[:rowlinks].each do |l|
          l[:colhead] = tb[:head][l[:col]]
          l[:rowlabel] = label
        end
        rows << { label: label, due: due, duehead: due_i && tb[:head][due_i] } if label =~ SERIES_LABEL
      end
    end
    tb[:row] = []
    tb[:rowlinks] = []
    tb[:th] = false
  end

  end_a = lambda do
    next unless cur_a
    cur_a[:text] = clean(cur_a[:text])
    links << cur_a
    cur_a[:table][:rowlinks] << cur_a if cur_a[:table]
    cur_a = nil
  end

  html.scan(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>|([^<]+)/m) do |close, tag, attrs, txt|
    if txt
      htext << txt if in_h
      cur_a[:text] << txt if cur_a
      block << txt
      tables.last[:cell] << txt if tables.last && tables.last[:cell]
      next
    end
    tag = tag.downcase
    end_a.call if cur_a && %w[td th tr table li p].include?(tag)
    if %w[p li div tr h1 h2 h3 h4 h5 br table section dd dt ul ol].include?(tag)
      b = clean(block)
      blocks << b unless b.empty?
      block = +''
    end
    tb = tables.last
    case tag
    when /\Ah[1-4]\z/
      if close.empty? then in_h = true; htext = +''
      else heading = clean(htext); in_h = false
      end
    when 'table'
      if close.empty? then tables.push({ head: [], row: [], cell: nil, rowlinks: [], th: false })
      else finish_row.call(tb); tables.pop
      end
    when 'tr'
      finish_row.call(tb)
    when 'td', 'th'
      next unless tb
      close_cell.call(tb)
      if close.empty?
        tb[:cell] = +''
        tb[:th] = true if tag == 'th'
      end
    when 'a'
      if close.empty?
        end_a.call
        href = attrs[/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i, 1] || attrs[/href\s*=\s*'([^']*)'/i, 1] || attrs[/href\s*=\s*([^\s>"']+)/i, 1]
        href = CGI.unescapeHTML(href.to_s)
        if (m = href.match(/submitSolution\('([^']+)',\s*'([^']+)'\)/))
          submits[m[2]] = m[1]
        end
        cur_a = { href: href, text: +'', heading: heading, col: tb ? tb[:row].size : nil, table: tb }
      else
        end_a.call
      end
    end
  end
  finish_row.call(tables.last) while tables.pop && tables.last
  b = clean(block)
  blocks << b unless b.empty?

  links = links.map do |l|
    next if l[:href].empty? || l[:href].start_with?('#', 'mailto:', 'javascript:')
    url = (URI.join(base, l[:href].strip).to_s rescue nil) or next
    keep = url =~ FILE_EXT || url =~ %r{polybox\.ethz\.ch/index\.php/s/} || url =~ /sam-?up\.math/i
    next unless keep
    l.merge(url: url)
  end.compact
  [links, blocks, rows, submits]
end

# ---------- Polybox ----------
def polybox_list(share_url)
  token = share_url[%r{/s/([A-Za-z0-9]+)}, 1] or return nil
  files = []
  queue = [['', 0]]
  until queue.empty? || files.size >= 80
    path, depth = queue.shift
    code, body = http("https://polybox.ethz.ch/public.php/webdav#{CGI.escape(path).gsub('%2F', '/').gsub('+', '%20')}/",
                      method: 'PROPFIND', headers: { 'Depth' => '1' }, auth: [token, ''])
    return nil unless code == 207
    body.scan(%r{<(?:\w+:)?response>(.*?)</(?:\w+:)?response>}mi).each do |(r)|
      href = CGI.unescape(r[%r{<(?:\w+:)?href>([^<]+)<}i, 1].to_s).sub(%r{\A/public\.php/webdav}, '')
      next if href.chomp('/') == path || href.chomp('/').empty?
      if r =~ /<(?:\w+:)?collection/i
        queue << [href.chomp('/'), depth + 1] if depth < 2
      else
        dir = File.dirname(href)
        name = File.basename(href)
        mod = r[%r{<(?:\w+:)?getlastmodified>([^<]+)<}i, 1]
        files << { name: name, dir: dir == '/' ? '' : dir,
                   url: "https://polybox.ethz.ch/index.php/s/#{token}/download?path=#{CGI.escape(dir)}&files=#{CGI.escape(name)}",
                   modified: (Time.parse(mod).utc.iso8601 rescue nil) }
      end
    end
  end
  files
rescue StandardError => e
  warn "  polybox #{share_url}: #{e.message}"
  nil
end

# ---------- VVZ: modalità d esame e bonus ----------
def vvz_info(id)
  url = "https://www.vvz.ethz.ch/Vorlesungsverzeichnis/lerneinheit.view?lerneinheitId=#{id}&semkez=#{SRC["semkez"]}&ansicht=LEISTUNGSKONTROLLE&lang=en"
  code, html = http(url)
  unless code == 200
    warn "  vvz #{id}: HTTP #{code}"
    return nil
  end
  rows = {}
  html.scan(%r{<tr[^>]*>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>}mi).each do |k, v|
    rows[clean(k.gsub(/<[^>]+>/, " "))] = clean(v.gsub(/<br\s*\/?>/i, "\n").gsub(/<[^>]+>/, " "))
  end
  { url: url, mode: rows["Mode of examination"], type: rows["Type"], extra: rows["Additional information on mode of examination"] }
rescue StandardError => e
  warn "  vvz #{id}: #{e.message}"
  nil
end

# ---------- Corso ----------
def index_course(id, cfg, prev)
  kind = SRC['semkez'].end_with?('W') ? 'HS' : 'FS'
  year = SRC['year']
  seen = {}
  (prev['files'] || []).each { |f| seen[f['url']] = f['firstSeen'] }
  out = { pages: cfg['pages'], files: [], series: [], bonusText: [], ok: true, checked: NOW }
  bonus = []
  series = {}
  cfg['pages'].each do |page|
    code, html = http(page)
    raise "HTTP #{code}" unless code == 200
    links, blocks, rows, submits = parse_page(html, page)
    bonus.concat(blocks.select { |b| b =~ /bonus/i && b.length.between?(40, 1500) })

    rows.each do |r|
      n = r[:label][SERIES_LABEL, 2].to_i
      t = time_from_header(r[:duehead]) || cfg['dueTime'] || '23:59'
      due = due_from(r[:due], year, kind, t)
      series[n] ||= { n: n, label: r[:label], due: due } if due
    end
    submits.each do |key, ts|
      n = key[/\d+/].to_i
      next if n.zero?
      local = Time.parse(ts.end_with?('Z') ? ts : "#{ts}Z").localtime
      series[n] = { n: n, label: "Serie #{n}", due: local.strftime('%Y-%m-%dT%H:%M') }
    end

    done = {}
    links.each do |l|
      next if done[l[:url]]
      done[l[:url]] = true
      cat = category(l[:text], l[:url], l[:heading], l[:colhead])
      title = l[:text]
      if title.gsub(/[()\[\]:]/, "").strip =~ GENERIC || title.length <= 2
        fname = File.basename(URI(l[:url]).path).sub(/\.[a-z0-9]+\z/i, "")
        title = l[:rowlabel].to_s.empty? ? fname : [l[:rowlabel], (cat == "solutions" ? "Lösung" : nil)].compact.join(" · ")
        title = fname if title.length <= 2 || title =~ /\A\d+\z/
        title = [l[:rowlabel], "Polybox"].compact.join(" · ") if l[:url] =~ /polybox/ && title == fname
      end
      title = File.basename(URI(l[:url]).path) if title.to_s.empty?
      base = { title: title, url: l[:url], cat: cat, section: l[:heading].to_s[0, 60],
               login: !!(l[:url] =~ %r{/auth/|moodle}) }
      if l[:url] =~ %r{polybox\.ethz\.ch/index\.php/s/}
        list = polybox_list(l[:url])
        if list && !list.empty?
          list.each do |f|
            c = %w[solutions exams notes].include?(cat) ? cat : "ta"
            out[:files] << { title: f[:name].sub(/\.[a-z0-9]+\z/i, ''), url: f[:url], cat: c, section: base[:section],
                             folder: (title =~ /\APolybox\z/i ? [f[:dir].sub(%r{\A/}, ""), ] : [title, f[:dir].sub(%r{\A/}, "")]).reject(&:empty?).join(" / ").then { |x| x.empty? ? l[:heading].to_s : x },
                             modified: f[:modified], login: false }
          end
          next
        end
        base[:folder] = 'Polybox'
      end
      out[:files] << base
    end
  end
  out[:series] = series.values.sort_by { |s| s[:n] }
  pagefiles = out[:files].reject { |f| f[:folder] }
  out[:series].each do |s|
    rx = /(?<![\d.])0?#{s[:n]}(?![\d.])/
    f = pagefiles.find { |x| x[:cat] == "series" && (x[:title] =~ rx || x[:url] =~ /(serie|set|sheet|blatt|a|ex|uebung)[_-]?0?#{s[:n]}\.pdf/i) }
    so = pagefiles.find { |x| x[:cat] == "solutions" && x[:title] =~ rx }
    s[:file] = f[:url] if f
    s[:sol] = so[:url] if so
  end
  out[:bonusText] = bonus.uniq.first(3).map { |b| b[0, 800] }
  out[:files].each { |f| f[:firstSeen] = seen[f[:url]] || NOW }
  if cfg["vvz"]
    v = vvz_info(cfg["vvz"])
    out[:exam] = v || prev["exam"]   # se il VVZ non risponde, tiene i dati precedenti
  end
  out
rescue StandardError => e
  warn "  #{id}: #{e.message}"
  (prev.empty? ? { pages: cfg['pages'], files: [], series: [], bonusText: [] } : prev).merge(ok: false, error: e.message, checked: NOW)
end

result = { generated: NOW, semkez: SRC['semkez'], courses: {} }
SRC['courses'].each do |id, cfg|
  warn "-> #{id}"
  r = index_course(id, cfg, (PREV['courses'] || {})[id] || {})
  result[:courses][id] = r
  warn "   #{r[:files].size} file, #{r[:series].size} serie, #{r[:bonusText].size} testi bonus#{r[:ok] ? '' : ' (ERRORE)'}"
end

# Riscrive il file solo se qualcosa è cambiato (a parte gli orari di controllo).
strip = ->(h) { JSON.parse(JSON.generate(h)).tap { |x| x.delete('generated'); (x['courses'] || {}).each_value { |c| c.delete('checked') } } }
if PREV.empty? || strip.call(PREV) != strip.call(result)
  File.write(OUT, JSON.pretty_generate(result) + "\n")
  warn 'index.json aggiornato'
else
  warn 'nessuna modifica'
end
