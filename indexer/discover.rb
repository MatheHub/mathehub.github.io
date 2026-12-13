#!/usr/bin/env ruby
# encoding: utf-8
#
# Mathe Hub – catalogo del semestre (da eseguire UNA volta a semestre da un computer normale:
# il VVZ blocca i server di GitHub).
#
#   ruby indexer/discover.rb 2027S        # semkez: 2026W = HS26, 2027S = FS27
#
# Legge dal VVZ tutti i corsi dei programmi indicati in data/programs.json e per ognuno
# numero, ID VVZ, titolo, ECTS, docenti, sito del corso, orario delle lezioni, modalità
# d'esame e testo sul bonus. Scrive data/catalog/<semkez>.json, che usano sia l'app sia
# l'indicizzatore dei file (indexer/index.rb, ogni 3 ore su GitHub Actions).

require_relative 'common'

SEMKEZ = ARGV[0] || abort('Uso: ruby indexer/discover.rb <semkez>, per esempio 2026W')
VVZ = 'https://www.vvz.ethz.ch/Vorlesungsverzeichnis'
CFG = JSON.parse(File.read(File.join(ROOT, 'data', 'programs.json')))
PLAN = File.read(File.join(ROOT, 'js', 'data.js'), encoding: 'UTF-8')
           .scan(/\['([a-z0-9]+)', '([^']+)', [\d.]+, '/).to_h
DAYS = { 'Mon' => 'mon', 'Tue' => 'tue', 'Wed' => 'wed', 'Thu' => 'thu', 'Fri' => 'fri' }.freeze

def get(url)
  sleep 0.3 # gentile con il VVZ
  code, body = http(url)
  raise "HTTP #{code} #{url}" unless code == 200
  body
end

# L'ID della sezione di un programma cambia ogni semestre: lo cerco nei risultati di una ricerca.
def program_id(name, seeds)
  seeds.each do |q|
    html = get("#{VVZ}/sucheLehrangebot.view?lang=en&search=on&semkez=#{SEMKEZ}&seite=0&lerneinheitstitel=#{CGI.escape(q)}")
    m = html.match(/abschnittId=(\d+)&amp;semkez=#{SEMKEZ}&amp;ansicht=1&amp;lang=en&amp;seite=1">#{Regexp.escape(name)}</) ||
        html.match(/abschnittId=(\d+)&semkez=#{SEMKEZ}&ansicht=1&lang=en&seite=1">#{Regexp.escape(name)}</)
    return m[1] if m
  end
  nil
end

def program_courses(abschnitt, lang = "en")
  html = get("#{VVZ}/sucheLehrangebot.view?abschnittId=#{abschnitt}&semkez=#{SEMKEZ}&ansicht=2&lang=#{lang}&seite=0")
  out = {}
  html.scan(%r{<b>(\d{3}-\d{4}-[0-9A-Z]{2,3}L)</b></td><td><b><a href="[^"]*lerneinheitId=(\d+)[^"]*">([^<]+)</a></b>(.*?)</tr>}m) do |num, lid, title, rest|
    site = rest[/<a href="(https?:[^"]+)"[^>]*class="symbolInfo"/, 1]
    ects = rest[/>([\d.]+)(?:&nbsp;|\s)credits?</, 1]
    lect = rest.scan(%r{class="emphasize">([^<]+)</a>}).flatten.map { |x| clean(x) }
    out[num] ||= { number: num, vvzId: lid.to_i, title: clean(title), ects: ects&.to_f, lecturers: lect.join(', '), site: site && clean(site) }
  end
  out
end

def schedule(c)
  html = get("#{VVZ}/lerneinheit.view?lerneinheitId=#{c[:vvzId]}&semkez=#{SEMKEZ}&ansicht=LEHRVERANSTALTUNGEN&lang=en")
  slots = []
  # Ogni parte del corso: "401-2283-00&nbsp;V" (V = lezione, U = esercitazione, G = lezione + esercizi…)
  html.split(/<tr><td>\d{3}-\d{4}-\d{2}(?:&nbsp;|\s)/).drop(1).each do |part|
    kind = part[/\A([A-Z])/, 1]
    next unless %w[V G].include?(kind)
    part.scan(%r{<tr>\s*<td class="td-small"[^>]*>(?:<a[^>]*>)?([^<]+)(?:</a>)?</td>\s*<td class="td-small"[^>]*>(?:<a[^>]*>)?([^<]+)(?:</a>)?</td>\s*<td class="td-small"[^>]*>(.*?)</td>}m) do |day, time, room|
      d = DAYS[clean(day)] or next # le date singole (recuperi) non entrano nell'orario settimanale
      a, z = clean(time).split('-')
      next unless a && z
      fix = ->(x) { x.include?(':') ? x : format('%02d:00', x.to_i) }
      r = clean(room.gsub(/<[^>]+>/, ' ')).sub(/\s*»\s*\z/, '')
      slots << [d, fix.call(a), fix.call(z), r]
    end
  end
  slots.uniq
end

def exam(c)
  html = get("#{VVZ}/lerneinheit.view?lerneinheitId=#{c[:vvzId]}&semkez=#{SEMKEZ}&ansicht=LEISTUNGSKONTROLLE&lang=en")
  rows = {}
  html.scan(%r{<tr[^>]*>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>}mi).each do |k, v|
    rows[clean(k.gsub(/<[^>]+>/, ' '))] ||= clean(v.gsub(/<br\s*\/?>/i, "\n").gsub(/<[^>]+>/, ' '))
  end
  { mode: rows['Mode of examination'], type: rows['Type'], extra: rows['Additional information on mode of examination'] }
end

def main_link(c)
  html = get("#{VVZ}/lerneinheit.view?lerneinheitId=#{c[:vvzId]}&semkez=#{SEMKEZ}&ansicht=LERNMATERIALIEN&lang=en")
  html[%r{Main link.*?<a href="(https?://[^"]+)"}m, 1]
end

# Abbinamento ai corsi del catalogo dell'app (js/data.js) per titolo.
def norm(s)
  s.to_s.downcase.unicode_normalize(:nfkd).gsub(/[^a-z0-9 ]/, ' ').squeeze(' ').strip
end
def variants(t)
  return [] unless t
  [t, t.sub(/\s*\(.*\)\s*/, ''), t[/\((.*)\)/, 1]].compact.map { |x| norm(x) }.reject(&:empty?).uniq
end

courses = {}
CFG['programs'].each do |p|
  id = program_id(p['name'], p['seeds']) or (warn "Programma non trovato: #{p['name']}"; next)
  list = program_courses(id)
  program_courses(id, "de").each { |n, c| list[n][:titleDe] = c[:title] if list[n] && c[:title] != list[n][:title] }
  warn "#{p['name']}: #{list.size} corsi (sezione #{id})"
  list.each { |n, c| courses[n] ||= c }
end
(CFG['extra'] || []).each do |n|
  next if courses[n]
  html = get("#{VVZ}/sucheLehrangebot.view?lang=en&search=on&semkez=#{SEMKEZ}&seite=0&lerneinheitscode=#{CGI.escape(n)}")
  html.scan(%r{<b>(#{Regexp.escape(n)})</b></td><td><b><a href="[^"]*lerneinheitId=(\d+)[^"]*">([^<]+)</a>}).first(1).each do |num, lid, t|
    courses[num] = { number: num, vvzId: lid.to_i, title: clean(t), ects: nil, lecturers: '', site: nil }
  end
end

overrides = (JSON.parse(File.read(File.join(ROOT, 'data', 'overrides.json'))) rescue {})
# Id Moodle più alto del semestre precedente (catalogo e dati dei corsi): i corsi nuovi hanno id più alti.
PREV_MOODLE = begin
  prev = Dir[File.join(ROOT, 'data', 'catalog', '*.json')].map { |f| File.basename(f, '.json') }.select { |k| k < SEMKEZ }.max
  ids = prev ? (Dir[File.join(ROOT, 'data', 'courses', prev, '*.json')] + [File.join(ROOT, 'data', 'catalog', "#{prev}.json")])
    .flat_map { |f| File.read(f).scan(%r{moodle-app\d*\.let\.ethz\.ch/course/view\.php\?id=(\d+)}).flatten.map(&:to_i) } : []
  ids.max || 0
end
courses.each_value.with_index do |c, i|
  warn "  [#{i + 1}/#{courses.size}] #{c[:number]} #{c[:title]}"
  begin
    c[:schedule] = schedule(c)
    c[:exam] = exam(c)
    c[:site] ||= main_link(c)
  rescue StandardError => e
    warn "    #{e.message}"
  end
  c[:site] = nil if c[:site].to_s =~ /vvz\.ethz\.ch/
  # Sito su Metaphor (D-MATH): uso quello del semestre giusto. Il VVZ a volte linka quello di un anno prima.
  cur = "https://metaphor.ethz.ch/x/#{SEMKEZ.to_i}/#{SEMKEZ.end_with?('W') ? 'hs' : 'fs'}/#{c[:number]}/"
  m = c[:site].to_s.match(%r{metaphor\.ethz\.ch/x/(\d{4})/(hs|fs)/}i)
  if (m && cur !~ %r{/x/#{m[1]}/#{m[2].downcase}/}) || (!c[:site] && c[:number].start_with?('401-'))
    code, body = http(cur)
    if code == 200 && body.size > 2000
      warn "    sito del semestre: #{cur}"
      c[:site] = cur
    elsif m
      c[:oldSite] = true
    end
  end
  c[:moodle] = c[:site] if c[:site].to_s =~ /moodle/
  # Un corso Moodle più vecchio di tutti quelli del semestre prima è di un anno fa: meglio lasciarlo trovare all'app.
  if (mid = c[:moodle].to_s[/[?&]id=(\d+)/, 1]) && mid.to_i < PREV_MOODLE
    warn "    Moodle dell'anno prima (id #{mid}): tolto"
    c[:moodle] = nil
    c[:site] = nil if c[:site].to_s =~ /moodle/
  end
  ov = overrides[c[:number]] || {}
  c.merge!(ov.transform_keys(&:to_sym))
  v = variants(c[:title]) | variants(c[:titleDe])
  c[:plan] ||= PLAN.find { |_pid, t| (variants(t) & v).any? }&.first
end
missing = PLAN.keys - courses.values.map { |c| c[:plan] }
warn "Corsi del catalogo dell'app non offerti (o non trovati) in #{SEMKEZ}: #{missing.join(', ')}"

dir = File.join(ROOT, 'data', 'catalog')
Dir.mkdir(dir) unless Dir.exist?(dir)
out = { semkez: SEMKEZ, generated: Time.now.utc.iso8601, courses: courses.values.sort_by { |c| c[:number] } }
File.write(File.join(dir, "#{SEMKEZ}.json"), JSON.pretty_generate(out) + "\n")
warn "Scritto data/catalog/#{SEMKEZ}.json (#{courses.size} corsi, #{courses.values.count { |c| c[:plan] }} abbinati al catalogo dell'app)"
