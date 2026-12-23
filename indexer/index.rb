#!/usr/bin/env ruby
# encoding: utf-8
#
# Mathe Hub – indicizzatore dei file pubblici dei siti dei corsi.
#
# Per ogni corso del catalogo del semestre (data/catalog/, creato da discover.rb) visita il sito
# e le cartelle Polybox pubbliche linkate, e scrive data/courses/<semkez>/<numero>.json con
# file, scadenze delle serie, testi sul bonus e una proposta di regola del bonus.
# Usa solo la libreria standard di Ruby. Gira ogni poche ore con GitHub Actions.

require_relative 'common'
require_relative 'groups'

NOW = Time.now.utc.iso8601
FILE_EXT = /\.(pdf|zip|ipynb|py|m|jl|r|tex|txt|djvu|ps|mp4|csv)(\?|#|\z)/i
GENERIC = /\A(polybox|download|pdf|link|here|hier|qui|submit|abgabe|upload|[\W\d]{0,2})\z/i
SERIES_LABEL = /\A(serie|set|sheet|blatt|übung|uebung|exercise sheet|problem set|assignment|aufgabenblatt|a)\s*(\d{1,2})\z/i
MONTHS = { 'jan' => 1, 'feb' => 2, 'mar' => 3, 'apr' => 4, 'may' => 5, 'mai' => 5, 'jun' => 6, 'jul' => 7, 'aug' => 8,
           'sep' => 9, 'oct' => 10, 'okt' => 10, 'nov' => 11, 'dec' => 12, 'dez' => 12 }.freeze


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
    keep = url =~ FILE_EXT || url =~ %r{polybox\.ethz\.ch/index\.php/s/} || url =~ /sam-?up\.math/i || url =~ %r{moodle-app\d*\.let\.ethz\.ch/course/view\.php}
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

# ---------- Proposta automatica della regola del bonus ----------
# Riconosce le formulazioni più comuni (in tedesco e inglese). Il risultato è solo una proposta:
# l'app la mostra come tale e chi usa l'app può correggerla.
def bonus_guess(texts)
  t = texts.join(' ')
           .gsub(/\\(?:small|mathrm|text|mathbf)\{([^}]*)\}/, '\1')
           .gsub(/\\cdot/, '·').gsub(/\\[()\[\],;]/, ' ').gsub(/\s+/, ' ')
  return nil if t.strip.empty? || t !~ /bonus/i
  num = ->(x) { x.to_s.tr(',', '.').to_f }
  ok = ->(x) { x && (0.05..1).cover?(num.(x)) }
  g = { source: t =~ /quiz|bonus[- ]?(exercise|aufgabe|übung)/i ? 'quiz' : 'series' }
  value = t[/(?:bonus|notenbonus)[^.]{0,60}?\b(0[.,]\d{1,3})\b/i, 1] || t[/\b(0[.,]\d{1,3})\s*(?:grade|noten)/i, 1]
  value = nil unless ok.(value)
  cap = t[/max(?:imal|imum)?\w*\s+(?:\w+\s+){0,3}?(?:of\s+|von\s+|betr\S*\s+(?:somit\s+)?)?(0[.,]\d{1,3})\b/i, 1]
  cap = nil unless ok.(cap)
  rate = t[/\b(?:P|points?|punkte?)\s*[·*×x]\s*(0[.,]\d+)/i, 1] || t[/\b(0[.,]\d+)\s*[·*×x]\s*(?:P|points?|punkte?)\b/i, 1] ||
         t[/\b(0[.,]\d+)\s*(?:grade points?\s*|notenpunkte?\s*)?(?:per|pro|for each|für jeden)\s+(?:point|punkt|quiz|exercise|aufgabe)/i, 1]
  if (m = t.match(/min\s*\(\s*(0[.,]\d+)\s*[×x*·]\s*\w+\s*[,;]\s*(0[.,]\d+)\s*\)/i))
    g.merge!(type: 'linear', rate: num.(m[1]), cap: num.(m[2]))
  elsif rate && (cap || value)
    g.merge!(type: 'linear', rate: num.(rate), cap: num.(cap || value))
  elsif (m = t.match(/(\d{1,3})\s*(?:%|percent|prozent)\s*(?:of|der|aller)?\s*(?:the\s*)?(?:points|punkte|exercises|aufgaben)/i))
    g.merge!(type: 'percent', pct: m[1].to_i)
    g[:value] = num.(value) if value
  elsif (m = t.match(/(\d{1,2})\s*(?:or more|oder mehr|\+|und mehr)?\s*(?:passed|bestandene|solved|gelöste)?\s*(quiz|quizze|quizzes|points|punkte|exercises|aufgaben)/i)) && value
    g.merge!(type: t =~ /proportional|anteilm|anteilig/i ? 'prop' : 'threshold', need: m[1].to_i, value: num.(value))
  else
    g[:type] = 'unknown'
    g[:cap] = num.(cap || value) if cap || value
  end
  g
end

# ---------- Corso ----------
def index_course(id, cfg, prev)
  kind = SEMKEZ.end_with?('W') ? 'HS' : 'FS'
  year = SEMKEZ.to_i
  seen = {}
  (prev['files'] || []).each { |f| seen[f['url']] = f['firstSeen'] }
  out = { pages: cfg['pages'], files: [], series: [], bonusText: [], ok: true, checked: NOW }
  bonus = []
  series = {}
cfg['pages'].each do |page|
  if page =~ %r{polybox\.ethz\.ch/index\.php/s/}
    (polybox_list(page) || []).each do |f|
      out[:files] << { title: f[:name].sub(/\.[a-z0-9]+\z/i, ''), url: f[:url], cat: category(f[:name], f[:url], f[:dir], nil),
                       folder: f[:dir].sub(%r{\A/}, ''), modified: f[:modified], login: false }
    end
    next
  end
  code, html, final = http(page)
    raise "HTTP #{code}" unless code == 200
    # Pagina d'ingresso che rimanda solo alla cartella dell'anno (es. lec.inf.ethz.ch/ifmp/ → ./2026/).
    hrefs = html.scan(/href="([^"#?]+)"/i).flatten
    sub = hrefs.find { |h| h =~ %r{\A(\./)?/?#{year}/?\z} }
    if sub && hrefs.size <= 6
      c2, h2, f2 = http(URI.join(final || page, sub).to_s)
      code, html, final = c2, h2, f2 if c2 == 200 # se la cartella chiede il login, resta la pagina d'ingresso
    end
    links, blocks, rows, submits = parse_page(html, final || page)
    # Gruppi di esercitazione: dalla pagina stessa o dalla sua pagina «Übungsgruppen» / «Exercise classes».
    gs = groups_from(html, final || page)
    if gs.empty? && (out[:groups] || []).empty?
      group_pages(html, final || page).each { |u| cd, h2, f2 = http(u); gs += groups_from(h2, f2 || u) if cd == 200 }
    end
    (out[:groups] ||= []).concat(gs)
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

    # Link al corso Moodle sul sito: serve all'app per trovare file, consegne e quiz su Moodle.
    ml = links.map { |l| l[:url] }.grep(%r{moodle-app\d*\.let\.ethz\.ch/course/view\.php\?id=\d+}).first
    out[:moodle] ||= ml if ml
    done = {}
    links.each do |l|
      next if l[:url] =~ %r{moodle-app\d*\.let\.ethz\.ch/course/view\.php}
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
  out[:exam] = cfg['exam']
  out[:groups] = (out[:groups] || []).uniq { |g| [g[:day], g[:from], g[:room], g[:ta]] }.first(60)
  out[:bonusGuess] = bonus_guess(out[:bonusText] + [cfg.dig('exam', 'extra')].compact)
  out
rescue StandardError => e
  warn "  #{id}: #{e.message}"
  (prev.empty? ? { pages: cfg["pages"], files: [], series: [], bonusText: [], exam: cfg["exam"] } : JSON.parse(JSON.generate(prev), symbolize_names: true)).merge(ok: false, error: e.message, checked: NOW)
end

# ---------- Tutti i corsi del catalogo del semestre ----------
# Il catalogo più recente in data/catalog/ (creato da indexer/discover.rb) dice quali corsi
# esistono e dove sono i loro siti. Per ognuno scrive data/courses/<semkez>/<numero>.json.
CATALOG_FILE = catalog_file
now = Time.now
# Futuro = le lezioni non sono ancora iniziate (date in js/data.js); se la data manca, ci si basa sul mese.
START = File.read(File.join(ROOT, 'js', 'data.js'), encoding: 'UTF-8')[/'#{File.basename(CATALOG_FILE, '.json')}': \['(\d{4}-\d\d-\d\d)'/, 1]
FUTURE = if START then now.strftime('%Y-%m-%d') < START
         else File.basename(CATALOG_FILE, '.json') > (now.month >= 8 ? "#{now.year}W" : now.month == 1 ? "#{now.year - 1}W" : "#{now.year}S") end
# Due mesi dopo l'inizio, un corso che linka ancora la cartella vecchia la usa davvero.
LATE = START && now > Time.parse(START) + 60 * 86_400
CATALOG = JSON.parse(File.read(CATALOG_FILE))
SEMKEZ = CATALOG['semkez']
OUTDIR = File.join(ROOT, 'data', 'courses', SEMKEZ)
Dir.mkdir(File.join(ROOT, 'data', 'courses')) unless Dir.exist?(File.join(ROOT, 'data', 'courses'))
Dir.mkdir(OUTDIR) unless Dir.exist?(OUTDIR)
OLD = (JSON.parse(File.read(File.join(ROOT, 'data', 'index.json')))['courses'] rescue {}) # formato della 0.3
ONLY = ARGV # facoltativo: numeri dei corsi da indicizzare (per provare)

strip = ->(h) { JSON.parse(JSON.generate(h)).tap { |x| x.delete('checked') } }
changed = 0
CATALOG['courses'].each do |c|
  next unless ONLY.empty? || ONLY.include?(c['number'])
  pages = c['pages'] || [c['site']].compact.reject { |u| u =~ /moodle|vvz\.ethz/ }
  # Semestre non ancora iniziato e sito dell'anno prima: si prova quello giusto (Metaphor), altrimenti si aspetta che esca.
  # A semestre iniziato si legge il sito che c'è (alcuni corsi tengono davvero l'indirizzo vecchio), ma non una
  # cartella Metaphor di un altro semestre (vedi LATE): ogni semestre ha la sua, e quella vecchia ha serie e scadenze di un anno fa.
  waiting = false
  site = nil
  cur = "https://metaphor.ethz.ch/x/#{SEMKEZ.to_i}/#{SEMKEZ.end_with?('W') ? 'hs' : 'fs'}/#{c['number']}/"
  own = %r{metaphor\.ethz\.ch/x/#{SEMKEZ.to_i}/#{SEMKEZ.end_with?('W') ? 'hs' : 'fs'}/}
  fresh = lambda do
    code, body = (http(cur) rescue [0, ''])
    code == 200 && body.size > 2000
  end
  # Corso D-MATH senza sito nel VVZ: si prova il suo indirizzo Metaphor.
  if pages.empty? && !c['site'] && !c['pages'] && c['number'].start_with?('401-') && fresh.call
    site = cur
    pages = [cur]
  end
  pages = pages.map do |u|
    meta = u =~ %r{metaphor\.ethz\.ch/x/\d{4}/}
    next u if meta ? (u =~ own || LATE) : !(FUTURE && stale_url?(u, SEMKEZ, c['number']))
    next(site = cur) if meta && fresh.call
    waiting = true
    nil
  end.compact
  file = File.join(OUTDIR, "#{c['number']}.json")
  prev = (JSON.parse(File.read(file)) rescue nil) || OLD[c['plan']] || {}
  cfg = c.merge('pages' => pages)
  r = index_course(c['number'], cfg, prev)
  r[:number] = c['number']
  r[:waiting] = true if waiting && pages.empty?
  r[:site] = site if site # il sito giusto del semestre, se il catalogo ha ancora quello vecchio o nessuno
  warn "#{c['number']} #{c['title'][0, 40]}: #{r[:files].size} file, #{r[:series].size} serie#{r[:ok] == false ? ' (ERRORE)' : ''}"
  next if !prev.empty? && strip.call(prev) == strip.call(r)
  File.write(file, JSON.pretty_generate(r) + "\n")
  changed += 1
end
warn "#{changed} file aggiornati in data/courses/#{SEMKEZ}/"
