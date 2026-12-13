# encoding: utf-8
# Gruppi di esercitazione (Übungsgruppen / exercise classes) letti dalle tabelle dei siti dei corsi:
# giorno, ora, aula, assistente e l'eventuale link del gruppo (pagina o Polybox del TA).
require 'uri'

GDAYS = { 'mo' => 'mon', 'mon' => 'mon', 'montag' => 'mon', 'monday' => 'mon', 'di' => 'tue', 'tue' => 'tue', 'tu' => 'tue', 'dienstag' => 'tue', 'tuesday' => 'tue',
          'mi' => 'wed', 'wed' => 'wed', 'we' => 'wed', 'mittwoch' => 'wed', 'wednesday' => 'wed', 'do' => 'thu', 'thu' => 'thu', 'th' => 'thu', 'donnerstag' => 'thu', 'thursday' => 'thu',
          'fr' => 'fri', 'fri' => 'fri', 'freitag' => 'fri', 'friday' => 'fri' }.freeze
GTIME = /\b(montag|dienstag|mittwoch|donnerstag|freitag|monday|tuesday|wednesday|thursday|friday|mon|tue|wed|thu|fri|mo|di|mi|do|fr|tu|we|th)\b\.?,?\s*(\d{1,2})(?:[:.](\d\d))?\s*(?:-|–|—|bis|to)\s*(\d{1,2})(?:[:.](\d\d))?/i
GROOM = /\b(?:(HG|LFW|CAB|CHN|ETZ|ETF|ML|NO|LEE|HIT|HCI|HPH|HIL|HPV|RZ|IFW|CLA|LEO|OAT|ONA|SOL|ETA|HPP|HPT|HPK|LFO|GXN|HXE|ENG|MM|NW|CHN|ZUE|CLD|IFW|HAD|HEM|MAI|LFV)\s+[A-Z]{1,2}\s*\d{1,3}(?:\.\d+)?)\b/
GNAME = /\A[[:upper:]][[:alpha:]'’.-]+(?:\s+(?:[[:upper:]][[:alpha:]'’.-]+|von|van|de|da|di|del|der|la|le))+\z/

def gclean(s)
  s.gsub(/<br\s*\/?>/i, ' ').gsub(/<[^>]+>/, ' ').gsub('&nbsp;', ' ').gsub('&amp;', '&').gsub(/&#(\d+);/) { [$1.to_i].pack('U') }
   .gsub(/&([aou])uml;/i) { { 'a' => 'ä', 'o' => 'ö', 'u' => 'ü', 'A' => 'Ä', 'O' => 'Ö', 'U' => 'Ü' }[$1] }.gsub(/\s+/, ' ').strip
end

def groups_from(html, base)
  out = []
  html.scan(%r{<tr\b[^>]*>(.*?)</tr>}mi).each do |(row)|
    cells = row.scan(%r{<t[dh]\b[^>]*>(.*?)</t[dh]>}mi).map { |(c)| [gclean(c), c] }
    next if cells.size < 2
    text = cells.map(&:first).join(' | ')
    m = text.match(GTIME) or next
    room = text[GROOM]
    ta = cells.map(&:first).find { |c| c !~ /\d/ && c =~ GNAME && c.length.between?(5, 60) && c !~ GTIME }
    next unless room || ta
    links = cells.flat_map { |(_, raw)| raw.scan(/href="([^"]+)"/i).flatten }.reject { |h| h =~ /\Amailto:|\Ajavascript:|\A#/ }
    link = links.map { |h| (URI.join(base, h).to_s rescue nil) }.compact.first
    from = format('%02d:%s', m[2].to_i, m[3] || '00')
    to = format('%02d:%s', m[4].to_i, m[5] || '00')
    next unless m[2].to_i.between?(7, 20) && m[4].to_i > m[2].to_i
    g = { day: GDAYS[m[1].downcase], from: from, to: to, room: room.to_s, ta: ta.to_s }
    g[:link] = link if link
    out << g
  end
  out.uniq { |g| [g[:day], g[:from], g[:room], g[:ta]] }
end

# Pagine «Übungsgruppen» / «Exercise classes» dello stesso sito, collegate dalla pagina del corso.
def group_pages(html, base)
  host = (URI(base).host rescue nil)
  html.scan(%r{<a\b[^>]*href="([^"#]+)"[^>]*>(.*?)</a>}mi).map { |h, t| [h, gclean(t)] }
      .select { |h, t| t =~ /\A(Übungsgruppen|Übungsstunden|Übungen|Exercise class(es)?|Exercise sessions?|Tutorials?|Exercise groups?)\z/i && h !~ /\.(pdf|zip)\z/i }
      .map { |h, _| (URI.join(base, h).to_s rescue nil) }.compact
      .select { |u| (URI(u).host rescue nil) == host && u.sub(/#.*/, '') != base.sub(/#.*/, '') }.uniq.first(2)
end
