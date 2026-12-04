import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'beco_diagonal.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'player',
    discord_id TEXT UNIQUE,
    discord_username TEXT,
    discord_avatar TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS characters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    character_name TEXT NOT NULL,
    house_slug TEXT NOT NULL DEFAULT 'sem-casa',
    galleons INTEGER NOT NULL DEFAULT 150,
    profession TEXT NOT NULL DEFAULT 'Aprendiz do Beco',
    wand TEXT NOT NULL DEFAULT 'A definir na Loja de Varinhas',
    biography TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS whitelist_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    applicant_name TEXT NOT NULL,
    discord_tag TEXT NOT NULL,
    discord_id TEXT,
    age INTEGER NOT NULL,
    character_name TEXT NOT NULL,
    preferred_house TEXT NOT NULL,
    character_backstory TEXT NOT NULL,
    rp_experience TEXT NOT NULL,
    conflict_scenario TEXT NOT NULL,
    rules_accepted INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'pending',
    reviewer_notes TEXT NOT NULL DEFAULT '',
    reviewed_by TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Comunicado',
    content TEXT NOT NULL,
    author_name TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS houses (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    motto TEXT NOT NULL,
    emblem_key TEXT NOT NULL,
    primary_color TEXT NOT NULL,
    accent_color TEXT NOT NULL,
    founder_lore TEXT NOT NULL,
    description TEXT NOT NULL,
    traits_json TEXT NOT NULL,
    virtues_json TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS shops (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    district TEXT NOT NULL,
    specialty TEXT NOT NULL,
    currency_range TEXT NOT NULL,
    owner_npc TEXT NOT NULL,
    description TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS portal_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

function seedInitialCatalog(): void {
  const houseCount = db.prepare('SELECT COUNT(*) as c FROM houses').get() as { c: number };
  if (houseCount.c === 0) {
    const insertHouse = db.prepare(`
      INSERT INTO houses (slug, name, motto, emblem_key, primary_color, accent_color, founder_lore, description, traits_json, virtues_json, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertHouse.run(
      'aurelius',
      'Casa Aurelius',
      'Ouro, Ordem e Juramento',
      'scales',
      '#C89B3C',
      '#4A3714',
      'Fundada pelos primeiros ourives e guardiões dos cofres subterrâneos do Beco Diagonal.',
      'Reúne estrategistas, negociantes de relíquias, banqueiros arcanos e líderes de guildas que movem a economia do distrito com honra contratual.',
      JSON.stringify(['Estratégia Mercantil', 'Diplomacia Arcana', 'Gestão de Guildas', 'Precisão Contratual']),
      JSON.stringify(['Palavra empenhada vale mais que galeões', 'Domínio do comércio e das leis do Beco', 'Lealdade entre sócios juramentados']),
      1
    );

    insertHouse.run(
      'rubrocorvo',
      'Casa Rubrocorvo',
      'Bravura Sob o Sinete Carmesim',
      'raven',
      '#9E2A3B',
      '#3B1018',
      'Nascida entre duelistas e vigias noturnos que patrulhavam as vielas contra contrabandos sombrios.',
      'Casa da ação decidida, da proteção às rotas comerciais e dos duelos formais. Seus membros atuam como aurores independentes, escoltas e defensores.',
      JSON.stringify(['Duelos Cerimoniais', 'Patrulha Noturna', 'Coragem Sob Pressão', 'Investigação']),
      JSON.stringify(['Proteger o distrito antes de buscar glória', 'Enfrentar qualquer ameaça cara a cara', 'Disciplina marcial e código de duelo']),
      2
    );

    insertHouse.run(
      'esmeraldina',
      'Casa Esmeraldina',
      'Segredos da Seiva e do Alambique',
      'serpent_flask',
      '#248A5E',
      '#0E3323',
      'Ergueu-se nos porões boticários onde raízes raras e destilados lunares eram cultivados à luz de velas.',
      'Lar dos mestres em poções, herbologia, medicina arcana e manufatura de ingredientes raros. Essencial para a sobrevivência e cura em toda a cidade.',
      JSON.stringify(['Alquimia Avançada', 'Botânica Oculta', 'Destilação Rara', 'Curandeirismo']),
      JSON.stringify(['Paciência em cada gota destilada', 'Conhecimento profundo da natureza mágica', 'Controle absoluto do mercado de elixires']),
      3
    );

    insertHouse.run(
      'noctisombra',
      'Casa Noctisombra',
      'Conhecimento Escrito à Meia-Noite',
      'crescent_quill',
      '#8F7E6A',
      '#262028',
      'Preservada por artífices de varinhas, cronistas e estudiosos dos arquivos proibidos da travessa.',
      'Abriga pesquisadores de feitiços antigos, artesãos de instrumentos mágicos, cronistas e figuras misteriosas que moldam os rumos políticos nos bastidores.',
      JSON.stringify(['Artesanato de Varinhas', 'Erudição Oculta', 'Encantamentos Finos', 'Crônica & Intriga']),
      JSON.stringify(['Observar antes de conjurar', 'Preservar a memória dos pergaminhos antigos', 'Maestria silenciosa acima do alarde']),
      4
    );
  }

  const shopCount = db.prepare('SELECT COUNT(*) as c FROM shops').get() as { c: number };
  if (shopCount.c === 0) {
    const insertShop = db.prepare(`
      INSERT INTO shops (slug, name, district, specialty, currency_range, owner_npc, description, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertShop.run(
      'olivaras-oficina',
      'Oficina de Varinhas & Núcleos',
      'Ala Norte do Calçamento',
      'Varinhas sob medida, núcleos raros e reparos arcanos',
      '45 – 320 Galeões',
      'Mestre Gideon Vane',
      'Cada jogador inicia sua jornada descobrindo a combinação de madeira, flexibilidade e núcleo que responde à sua assinatura mágica.',
      1
    );
    insertShop.run(
      'boticario-esmeralda',
      'Boticário da Raiz Oculta',
      'Travessa dos Alambiques',
      'Ingredientes alquímicos, frascos e receitas controladas',
      '12 – 180 Galeões',
      'Senhora Isolde Thorne',
      'Abastece curandeiros e alquimistas com ervas colhidas em expedições sazonais, além de encomendas privadas sob contrato.',
      2
    );
    insertShop.run(
      'cofres-gringotes',
      'Casa Bancária & Câmbio Real',
      'Praça Central do Beco',
      'Custódia de galeões, empréstimos de guilda e leilões',
      'Cofres a partir de 250 Galeões',
      'Conselho dos Tesoureiros',
      'Regula a circulação monetária do servidor, emite letras de crédito para proprietários de lojas e registra impostos comerciais.',
      3
    );
    insertShop.run(
      'alfaiataria-veludo',
      'Alfaiataria Manto & Sinete',
      'Galeria das Lanternas',
      'Capas cerimoniais, brasões bordados e vestes de casa',
      '30 – 210 Galeões',
      'Madame Céleste Moreau',
      'Veste aprendizes, mercadores e oficiais com tecidos encantados que identificam patentes, casas e linhagens em cena.',
      4
    );
    insertShop.run(
      'pergaminhos-noctis',
      'Livraria & Pergaminhos Selados',
      'Beco das Sombras',
      'Grimórios de estudo, tintas mágicas e selos de cera',
      '18 – 140 Galeões',
      'Arquivista Corvus Belmont',
      'Fornece tomos de pesquisa para progressão de profissões, contratos autenticados e crônicas oficiais do universo.',
      5
    );
    insertShop.run(
      'taverna-caldeirao',
      'Taverna do Caldeirão Dourado',
      'Entrada da Rua Principal',
      'Ponto de encontro social, boatos e contratos de missão',
      '4 – 35 Galeões',
      'Estalajadeiro Barnabé Holt',
      'O coração vivo do roleplay noturno: onde viajantes recém-aprovados na whitelist escutam rumores e fecham alianças.',
      6
    );
  }

  const rulesCount = db.prepare('SELECT COUNT(*) as c FROM rules').get() as { c: number };
  if (rulesCount.c === 0) {
    const insertRule = db.prepare(`
      INSERT INTO rules (category, title, description, sort_order)
      VALUES (?, ?, ?, ?)
    `);
    insertRule.run(
      'Imersão & Roleplay',
      'Interpretação Contínua (In-Character)',
      'Dentro do Beco Diagonal RP, mantenha a coerência do seu personagem em todo momento. Assuntos externos (OOC) devem permanecer estritamente nos canais apropriados do Discord.',
      1
    );
    insertRule.run(
      'Imersão & Roleplay',
      'Proibido Metagaming e Powergaming',
      'Não utilize informações obtidas fora do jogo (transmissões, Discord ou perfis) para beneficiar seu personagem, nem force ações sem dar chance legítima de reação ao outro jogador.',
      2
    );
    insertRule.run(
      'Economia & Comércio',
      'Registro Comercial e Galeões',
      'Toda negociação de lojas, empréstimos de guildas e transações de alto valor deve respeitar o sistema econômico do servidor. Exploração de falhas ou duplicação resulta em banimento imediato.',
      3
    );
    insertRule.run(
      'Combate & Duelos',
      'Amor à Vida (FearRP) e Consequências',
      'Valorize a integridade física e a reputação do seu personagem diante de ameaças reais ou desvantagem numérica. Duelos fatais exigem contexto narrativo prévio e aprovação da equipe.',
      4
    );
    insertRule.run(
      'Comunidade & Conduta',
      'Respeito Absoluto Fora de Cena',
      'Conflitos entre personagens não se estendem aos jogadores. Discurso de ódio, assédio, discriminação ou perseguição são tolerância zero em todas as plataformas do Beco Diagonal RP.',
      5
    );
  }

  const settingsCount = db.prepare('SELECT COUNT(*) as c FROM portal_settings').get() as { c: number };
  if (settingsCount.c === 0) {
    const insertSetting = db.prepare(`
      INSERT INTO portal_settings (key, value) VALUES (?, ?)
    `);
    insertSetting.run('hero_headline', 'Sua história começa aqui.');
    insertSetting.run(
      'hero_subtitle',
      'Um universo de roleplay sério, economia viva em galeões, comércio autoral e intrigas arcanas nas vielas iluminadas por lanternas do Beco Diagonal RP.'
    );
    insertSetting.run('server_connect_address', 'Disponível após aprovação na Whitelist');
    insertSetting.run('server_season', 'Temporada I · Crônicas da Travessa');
    insertSetting.run('discord_invite_url', 'https://discord.com');
    insertSetting.run('discord_support_url', 'https://discord.com');
    insertSetting.run('game_server_status_url', '');
  }

  const announcementCount = db.prepare('SELECT COUNT(*) as c FROM announcements').get() as { c: number };
  if (announcementCount.c === 0) {
    const insertAnnouncement = db.prepare(`
      INSERT INTO announcements (title, category, content, author_name, pinned) VALUES (?, ?, ?, ?, ?)
    `);
    insertAnnouncement.run(
      'Abertura Oficial das Inscrições de Whitelist',
      'Admissão',
      'O Conselho do Beco Diagonal RP abriu o formulário oficial para novos moradores, mercadores e aprendizes. Leia as regras com atenção antes de enviar sua história de personagem.',
      'Conselho Administrativo',
      1
    );
    insertAnnouncement.run(
      'Diretrizes da Economia Inicial e Licenças de Lojas',
      'Economia',
      'Todos os cidadãos admitidos iniciam com 150 Galeões registrados no Banco Central. Licenças comerciais para bancas e oficinas serão leiloadas na primeira semana de temporada.',
      'Tesouraria do Beco',
      0
    );
  }
}

seedInitialCatalog();

export function logPlayerActivity(userId: number, eventType: string, description: string): void {
  db.prepare('INSERT INTO activity_logs (user_id, event_type, description) VALUES (?, ?, ?)').run(
    userId,
    eventType,
    description
  );
}
