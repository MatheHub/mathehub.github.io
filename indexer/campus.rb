# encoding: utf-8
# Edifici ETH e spazi studio per la pagina «Orientamento» → data/campus.json.
# Fonti pubbliche:
#  - elenco edifici della pagina ETH «Gebäudeorientierung» (indirizzo, coordinate, ISC)
#  - PolyMaps (arcgis-prd-web.ethz.ch): quali edifici hanno le piante dei piani,
#    i piani di ogni edificio e i posti di lavoro pubblici per studenti.
# Gli edifici cambiano di rado: basta lanciarlo a mano ogni tanto (ruby indexer/campus.rb).
require_relative 'common'
require 'set'

ORIENT = 'https://ethz.ch/staffnet/de/service/raeume-gebaeude/orientierung/_jcr_content/par'
GIS = 'https://arcgis-prd-web.ethz.ch/server/rest/services/EGDB'

def get_json(url)
  code, body = http(url, headers: { 'Accept' => 'application/json' })
  raise "#{code} #{url}" unless code == 200
  JSON.parse(body)
end

def gis(layer, where, fields)
  out = []
  offset = 0
  loop do
    q = URI.encode_www_form(f: 'json', where: where, outFields: fields, returnGeometry: false,
                            orderByFields: 'OBJECTID', resultOffset: offset, resultRecordCount: 2000)
    j = get_json("#{GIS}/#{layer}/query?#{q}")
    feats = (j['features'] || []).map { |x| x['attributes'] }
    out.concat(feats)
    break if feats.size < 2000
    offset += 2000
  end
  out
end

all = get_json("#{ORIENT}/scriptnode.proxy.json?p&response=application/json")['findPropertyResponse']['return']
zz = get_json("#{ORIENT}/twocolumn/par_left/scriptnode.proxy.json?p&args0=ZZ&response=application/json")['arealDetailsResponse']['return'].map { |b| b['code'] }
zh = get_json("#{ORIENT}/twocolumn/par_right/scriptnode.proxy.json?p&args0=ZH&response=application/json")['arealDetailsResponse']['return'].map { |b| b['code'] }

fac = gis('Facilities/FeatureServer/7', '1=1', 'FACILITY_ID,NAME').map { |f| f['NAME'] }.to_set
levels = Hash.new { |h, k| h[k] = [] }
gis('Levels/FeatureServer/4', '1=1', 'FACILITY_ID,NAME_SHORT,VERTICAL_ORDER')
  .each { |l| levels[l['FACILITY_ID'].to_s.sub(/^ETH\./, '')] << [l['VERTICAL_ORDER'].to_i, l['NAME_SHORT']] }

buildings = all.map do |b|
  code = b['code'].to_s.strip
  next if code.empty? || b['latitude'].to_f.zero?
  name = b['name'].to_s.sub(/\A#{Regexp.escape(code)}\s*-\s*/, '').strip
  area = zz.include?(code) ? 'ZZ' : zh.include?(code) ? 'ZH' : b['city'] == 'Zürich' ? 'ZO' : 'X'
  r = { c: code, n: name, a: b['street'].to_s.strip, z: b['PLZ'].to_s, o: b['city'].to_s.strip,
        lat: b['latitude'].to_f.round(6), lon: b['longitude'].to_f.round(6), ar: area }
  r[:isc] = b['iscShort'] unless b['iscShort'].to_s.empty?
  r[:pm] = 1 if fac.include?(code)
  fl = levels[code].sort.map(&:last).uniq
  r[:fl] = fl unless fl.empty?
  r
end.compact.uniq { |b| b[:c] }.sort_by { |b| b[:c] }

# Posti di lavoro pubblici (aule studio) e biblioteche segnati in PolyMaps.
codes = buildings.map { |b| b[:c] }.to_set
spaces = gis('Units/FeatureServer/3', "USE_TYPE IN ('Arbeitsplatz','Bibliothek')", 'NAME,USE_TYPE')
         .map { |u| { r: u['NAME'].to_s.strip.squeeze(' '), k: u['USE_TYPE'] == 'Bibliothek' ? 'lib' : 'study' } }
         .reject { |u| u[:r].empty? }.uniq { |u| u[:r] }
         .select { |u| codes.include?(u[:r].split(' ').first) }.sort_by { |u| u[:r] }

out = { updated: Time.now.strftime('%Y-%m-%d'), buildings: buildings, spaces: spaces }
File.write(File.join(ROOT, 'data', 'campus.json'), JSON.generate(out))
puts "#{buildings.size} edifici (#{buildings.count { |b| b[:pm] }} con piante PolyMaps), #{spaces.size} spazi"
puts buildings.group_by { |b| b[:ar] }.map { |k, v| "#{k}: #{v.size}" }.join(', ')
