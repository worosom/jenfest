// Describes everything a faction can hold, following the RemQuest Faction Leader Guide.
// Drives both the faction page (read) and the leader dashboard (edit).
//
// type: 'text' (one line), 'textarea' (paragraph), 'list' (one entry per line)
// private: stored in factionSecrets/{factionId}, visible only to the leader and Questmasters

export const FACTION_SECTIONS = [
  {
    id: 'identity',
    title: 'Identity',
    blurb: 'Each faction should have its own little culture.',
    fields: [
      { key: 'leaderTitle', label: 'Leader title', type: 'text', hint: 'What do your people call you?' },
      { key: 'greeting', label: 'Greeting', type: 'text', hint: 'Pirates never shake hands. They bump elbows.' },
      { key: 'motto', label: 'Motto', type: 'text' },
      { key: 'symbol', label: 'Colors / symbol', type: 'text' },
      { key: 'identifyingItem', label: 'Identifying item', type: 'text', hint: 'Bandana, ring, patch, ribbon, necklace, face paint…' },
      { key: 'tradition', label: 'Tradition or ritual', type: 'textarea' },
      { key: 'values', label: 'What we value', type: 'text' },
      { key: 'dislikes', label: 'What we dislike', type: 'text' },
      { key: 'stereotype', label: 'A stereotype about us', type: 'text' },
      { key: 'stereotypeOfOther', label: 'Our stereotype about another faction', type: 'text' },
    ],
  },
  {
    id: 'territory',
    title: 'Territory',
    blurb: 'Someone walking into the camp should immediately know whose territory they have entered.',
    fields: [
      { key: 'camp', label: 'Camp / territory', type: 'textarea', hint: 'Where is it? Entrance, fire area, where the leader holds court.' },
      { key: 'flag', label: 'Flag, banner, or sign', type: 'text' },
      { key: 'landmark', label: 'Weird landmark, shrine, or monument', type: 'text' },
      { key: 'mailbox', label: 'Mailbox', type: 'text', hint: 'Where is it? Check it regularly.' },
    ],
  },
  {
    id: 'economy',
    title: 'Currency & Market',
    blurb: 'Do not make currency unlimited. Scarcity creates trading.',
    fields: [
      { key: 'currencyName', label: 'Currency name', type: 'text' },
      { key: 'currencyForm', label: 'What it is', type: 'text', hint: 'Coins, gems, beads, bones, bottle caps, shells, something completely ridiculous…' },
      { key: 'currencyEarn', label: 'How people earn it', type: 'textarea' },
      { key: 'currencySpend', label: 'What it buys', type: 'textarea' },
      { key: 'acceptsOthers', label: 'Other currencies accepted', type: 'text' },
      { key: 'exchangeRate', label: 'Exchange rate', type: 'text' },
      { key: 'market', label: 'Market', type: 'list', hint: 'Not everything needs to cost money. Maybe the Garden only gives you a flower if you sing them a song.' },
    ],
  },
  {
    id: 'trade',
    title: 'Items, Services & Rewards',
    blurb: 'Your faction cannot have everything it needs.',
    fields: [
      { key: 'items', label: 'Special items others need', type: 'list', hint: '2–3 things other factions cannot easily get anywhere else.' },
      { key: 'services', label: 'What only we can do', type: 'list', hint: 'Remove curses, grant titles, smuggle goods, exchange currency, give blessings, issue permits…' },
      { key: 'cannotDo', label: 'What we cannot do', type: 'list', hint: 'Pirates cannot perform marriages. Knights cannot remove curses.' },
      { key: 'rewards', label: 'Rewards that cannot be bought', type: 'list', hint: 'A ring, patch, stamp, mark, title… FRIEND OF THE PIRATES' },
      { key: 'earnable', label: 'Something outsiders can earn', type: 'text' },
      { key: 'outsidersWant', label: 'Something outsiders desperately want', type: 'text' },
      { key: 'factionNeeds', label: 'Something we desperately need', type: 'text' },
    ],
  },
  {
    id: 'politics',
    title: 'Laws, Jobs & Relations',
    blurb: 'Leaders can change their laws during RemQuest.',
    fields: [
      { key: 'laws', label: 'Laws & customs', type: 'list', hint: 'Keep them fun and non-disruptive.' },
      { key: 'jobs', label: 'Jobs & titles', type: 'list', hint: 'Treasurer, Merchant, Questmaster, Ambassador, Sheriff, Spy, Priest, Town drunk…' },
      { key: 'trust', label: 'A faction we trust', type: 'text' },
      { key: 'distrust', label: 'A faction we distrust', type: 'text' },
      { key: 'needFrom', label: 'A faction we need something from', type: 'text' },
    ],
  },
  {
    id: 'trouble',
    title: 'Problem & Mystery',
    blurb: 'You don\'t even necessarily need an answer beforehand. Let RemFest create the answer.',
    fields: [
      { key: 'problem', label: 'Ongoing problem', type: 'textarea', hint: 'Their sacred flower has disappeared. Their treasure map is incomplete.' },
      { key: 'mystery', label: 'Mystery', type: 'textarea', hint: 'Why is there a chair nobody is allowed to sit in?' },
    ],
  },
  {
    id: 'quests',
    title: 'Quest Supply',
    blurb: '5 easy, 5 social, 5 faction, 3 difficult, 2 secret/weird.',
    fields: [
      { key: 'questIdeas', label: 'Quests ready to give', type: 'list', private: true, hint: '"Bring us firewood." "Share a drink with a Pirate." "Ask the Wizard why the pond is angry."' },
    ],
  },
  {
    id: 'religion',
    title: 'Religious Beliefs',
    blurb: 'It does not need to be serious or complicated.',
    fields: [
      { key: 'religionName', label: 'Name of the faith', type: 'text', hint: 'The Church of the Beans. The Amphibian Faith. The Church of Dog.' },
      { key: 'beliefs', label: 'What we believe in', type: 'textarea' },
      { key: 'sacredObject', label: 'Sacred object or symbol', type: 'text' },
      { key: 'sacredPlace', label: 'Sacred place', type: 'text' },
      { key: 'ritual', label: 'Ritual or tradition', type: 'text' },
      { key: 'offering', label: 'Offering or sacrifice', type: 'text' },
      { key: 'superstition', label: 'Superstition', type: 'text' },
      { key: 'taboo', label: 'Religious rule or taboo', type: 'text' },
      { key: 'prophecy', label: 'Prophecy or teaching', type: 'text' },
      { key: 'viewOfOthers', label: 'How we view another religion', type: 'text' },
      { key: 'ruleBreaking', label: 'When someone breaks the rules', type: 'text' },
      { key: 'howToConvert', label: 'How outsiders can participate or convert', type: 'text' },
    ],
  },
  {
    id: 'secrets',
    title: 'Secrets & Rumors',
    blurb: 'Some true. Some false. Some uncertain. Who deserves this information?',
    private: true,
    fields: [
      { key: 'secrets', label: 'Secrets', type: 'list', private: true, hint: '"Someone among the Knights is a traitor."' },
      { key: 'rumors', label: 'Rumors to spread', type: 'list', private: true, hint: '"The Dragon Egg must never enter the Lowlands."' },
    ],
  },
];

export const ALL_FIELDS = FACTION_SECTIONS.flatMap((s) => s.fields);
export const PUBLIC_FIELDS = ALL_FIELDS.filter((f) => !f.private);
export const PRIVATE_FIELDS = ALL_FIELDS.filter((f) => f.private);

const has = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim().length > 0 : !!v);
const count = (v) => (Array.isArray(v) ? v.length : 0);

// The RemQuest Faction Leader Checklist: "Before RemFest, every faction should have:"
export const LEADER_CHECKLIST = [
  { label: 'Camp / territory', done: (f) => has(f.camp) },
  { label: 'Flag or sign', done: (f) => has(f.flag) },
  { label: 'Faction leader', done: (f) => has(f.leaderId) },
  { label: 'Identifying clothing/item', done: (f) => has(f.identifyingItem) },
  { label: 'Greeting', done: (f) => has(f.greeting) },
  { label: 'Motto', done: (f) => has(f.motto) },
  { label: 'Currency', done: (f) => has(f.currencyName) },
  { label: 'Market', done: (f) => has(f.market) },
  { label: '2–3 exclusive items', done: (f) => count(f.items) >= 2 },
  { label: '1–2 exclusive services/abilities', done: (f) => count(f.services) >= 1 },
  { label: 'Mailbox', done: (f) => has(f.mailbox) },
  { label: 'Quest supply', done: (f, p) => count(p.questIdeas) >= 20, progress: (f, p) => `${count(p.questIdeas)}/20` },
  { label: 'Faction rewards', done: (f) => has(f.rewards) },
  { label: 'Faction laws/customs', done: (f) => has(f.laws) },
  { label: 'At least one faction secret', done: (f, p) => has(p.secrets) },
  { label: 'Several rumors', done: (f, p) => count(p.rumors) >= 2 },
  { label: 'Relationship with other factions', done: (f) => has(f.trust) && has(f.distrust) && has(f.needFrom) },
  { label: 'One ongoing faction problem', done: (f) => has(f.problem) },
  { label: 'One mystery', done: (f) => has(f.mystery) },
  { label: 'Jobs/titles for faction members', done: (f) => has(f.jobs) },
  { label: 'Something outsiders can earn', done: (f) => has(f.earnable) },
  { label: 'Something outsiders desperately want', done: (f) => has(f.outsidersWant) },
  { label: 'Something the faction desperately needs', done: (f) => has(f.factionNeeds) },
];

export const hasValue = has;
