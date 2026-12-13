# encoding: utf-8
# Estrae il testo dei PDF pubblici dei corsi (siti e Polybox), pagina per pagina, per la ricerca nell'app.
# Gira su GitHub Actions dopo index.rb (serve pdftotext, pacchetto poppler-utils).
# Scrive data/text/<semkez>/<numero>.json = { "files": { url => { "p" => [testo pagina 1, …] } } }.
# Un PDF già letto non viene riscaricato; quelli che non si leggono si riprovano dopo 7 giorni.
require_relative 'common'
require 'tmpdir'
require 'open3'
require 'fileutils'

MAX_BYTES = 40 * 1024 * 1024
MAX_PAGE = 6000          # caratteri per pagina
MAX_PAGES = 600
MAX_NEW = (ENV['TEXT_MAX_NEW'] || 400).to_i # PDF nuovi per giro, per restare nei tempi
abort 'pdftotext non trovato (sudo apt-get install poppler-utils)' unless system('which pdftotext > /dev/null')

catalog = Dir[File.join(ROOT, 'data/catalog/*.json')].max or abort 'nessun catalogo'
semkez = File.basename(catalog, '.json')
only = ARGV
fresh = 0
changed = 0

def pdf_text(url)
  dav, auth = polybox_dav(url)
  code, body = http(dav || url, auth: auth, raw: true)
  return [nil, "HTTP #{code}"] unless code == 200
  return [nil, 'non è un PDF'] unless body.start_with?('%PDF')
  return [nil, 'troppo grande'] if body.bytesize > MAX_BYTES
  Dir.mktmpdir do |d|
    f = File.join(d, 'f.pdf')
    File.binwrite(f, body)
    out, st = Open3.capture2('pdftotext', '-q', '-enc', 'UTF-8', f, '-')
    return [nil, 'pdftotext'] unless st.success?
    pages = out.force_encoding('UTF-8').scrub(' ').split("\f").first(MAX_PAGES)
                .map { |p| p.gsub(/-\n(?=\p{Ll})/, '').gsub(/[[:space:]]+/, ' ').strip[0, MAX_PAGE] }
    pages.pop while pages.any? && pages.last.empty?
    [pages, nil]
  end
rescue StandardError => e
  [nil, e.class.name]
end

Dir[File.join(ROOT, "data/courses/#{semkez}/*.json")].sort.each do |cf|
  course = JSON.parse(File.read(cf))
  num = course['number'] || File.basename(cf, '.json')
  next if only.any? && !only.include?(num)
  out_file = File.join(ROOT, "data/text/#{semkez}/#{num}.json")
  prev = File.exist?(out_file) ? (JSON.parse(File.read(out_file))['files'] || {}) : {}
  urls = (course['files'] || []).reject { |f| f['login'] }.map { |f| f['url'] }
  urls += (course['series'] || []).flat_map { |s| [s['file'], s['sol']] }
  urls = urls.compact.uniq.select { |u| u =~ /\.pdf(\z|[?#&])/i || u =~ /files=[^&]*\.pdf/i }
  files = {}
  urls.each do |u|
    old = prev[u]
    if old && (old['p'] || (old['err'] && Time.now - Time.parse(old['at']) < 7 * 86_400))
      files[u] = old
      next
    end
    next if fresh >= MAX_NEW
    fresh += 1
    pages, err = pdf_text(u)
    files[u] = pages ? { 'p' => pages } : { 'err' => err, 'at' => Time.now.utc.iso8601 }
  end
  next if files.empty? && prev.empty?
  next if files == prev
  FileUtils.mkdir_p(File.dirname(out_file))
  File.write(out_file, JSON.generate({ 'files' => files }))
  changed += 1
  ok = files.count { |_, v| v['p'] }
  puts "#{num}: #{ok}/#{files.size} PDF letti, #{(File.size(out_file) / 1024.0).round} kB"
end
puts "#{changed} indici di testo aggiornati, #{fresh} PDF scaricati"
