# encoding: utf-8
# Funzioni comuni agli script di Mathe Hub (solo libreria standard di Ruby).
require 'net/http'
require 'uri'
require 'json'
require 'cgi'
require 'time'

Encoding.default_external = 'UTF-8'
ENV['TZ'] = 'Europe/Zurich'
ROOT = File.expand_path('..', __dir__)
UA = 'MatheHub-indexer/1.0 (+https://github.com/MatheHub/mathehub.github.io)'

def http(url, method: 'GET', headers: {}, auth: nil, limit: 5, raw: false)
  uri = URI(url)
  Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == 'https', open_timeout: 15, read_timeout: 30) do |h|
    req = (method == 'PROPFIND' ? Net::HTTP::Propfind : Net::HTTP::Get).new(uri)
    req['User-Agent'] = UA
    headers.each { |k, v| req[k] = v }
    req.basic_auth(*auth) if auth
    res = h.request(req)
    if res.is_a?(Net::HTTPRedirection) && limit.positive?
      return http(URI.join(url, res['location']).to_s, method: method, headers: headers, auth: auth, limit: limit - 1, raw: raw)
    end
    body = (res.body || '').dup
    [res.code.to_i, raw ? body.force_encoding('BINARY') : body.force_encoding('UTF-8').scrub('?'), url]
  end
end

ENT = { "auml" => "ä", "ouml" => "ö", "uuml" => "ü", "Auml" => "Ä", "Ouml" => "Ö", "Uuml" => "Ü", "szlig" => "ß", "eacute" => "é", "egrave" => "è", "agrave" => "à", "nbsp" => " ", "ndash" => "–", "mdash" => "—", "rsquo" => "’", "lsquo" => "‘", "laquo" => "«", "raquo" => "»", "ldquo" => "“", "rdquo" => "”", "hellip" => "…" }.freeze

def clean(s)
  CGI.unescapeHTML(s.to_s.gsub(/&([A-Za-z]+);/) { ENT[$1] || $& }).gsub(/[[:space:]]+/, ' ').strip
end

# Link pubblico di Polybox («…/s/TOKEN/download?path=/x&files=y.pdf») → indirizzo WebDAV leggibile con il token.
def polybox_dav(url)
  tok = url[%r{polybox\.ethz\.ch/index\.php/s/([A-Za-z0-9]+)}, 1] or return nil
  q = URI.decode_www_form(URI(url).query.to_s).to_h
  return nil unless q['files']
  path = [q['path'].to_s, q['files']].join('/').squeeze('/').sub(%r{\A/}, '')
  ["https://polybox.ethz.ch/public.php/webdav/#{path.split('/').map { |p| URI.encode_www_form_component(p).gsub('+', '%20') }.join('/')}", [tok, '']]
end
