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
UA = 'MatheHub-indexer/1.0 (+https://github.com/wsdvvkfjjs-code/mathe-hub)'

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
    [res.code.to_i, (res.body || '').dup.force_encoding('UTF-8').scrub('?'), url]
  end
end

ENT = { "auml" => "ä", "ouml" => "ö", "uuml" => "ü", "Auml" => "Ä", "Ouml" => "Ö", "Uuml" => "Ü", "szlig" => "ß", "eacute" => "é", "egrave" => "è", "agrave" => "à", "nbsp" => " ", "ndash" => "–", "mdash" => "—", "rsquo" => "’", "lsquo" => "‘", "laquo" => "«", "raquo" => "»", "ldquo" => "“", "rdquo" => "”", "hellip" => "…" }.freeze

def clean(s)
  CGI.unescapeHTML(s.to_s.gsub(/&([A-Za-z]+);/) { ENT[$1] || $& }).gsub(/[[:space:]]+/, ' ').strip
end
