const express = require('express');
const cors = require('cors');
const { createClient } = require('redis');

const app = express();
const PORT = 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// Redis client
const redisClient = createClient({
  url: 'redis://localhost:6379'
});

redisClient.connect()
  .then(() => console.log('✅ Connected to Redis'))
  .catch(err => console.error('Redis connection error:', err));

// Initialize voting options (run once)
const initOptions = async () => {
  const exists = await redisClient.exists('vote:options');
  if (!exists) {
    await redisClient.hSet('vote:options', {
      'Option A': 'First option',
      'Option B': 'Second option',
      'Option C': 'Third option'
    });

    await redisClient.zAdd('vote:results', [
      { score: 0, value: 'Option A' },
      { score: 0, value: 'Option B' },
      { score: 0, value: 'Option C' }
    ]);

    console.log('🟢 Voting options initialized');
  }
};

initOptions();

// Routes

// Get voting options
/*app.get('/options', async (req, res) => {
  const options = await redisClient.hGetAll('vote:options');
  res.json(options);
});*/

app.get('/options', async (req, res) => {
  const options = await redisClient.hGetAll('vote:options');

  const formatted = Object.keys(options).map(key => ({
    name: key,
    description: options[key]
  }));

  res.json(formatted);
});


// Vote for an option
app.post('/vote', async (req, res) => {
  const { option } = req.body;

  if (!option) {
    return res.status(400).json({ error: 'Option is required' });
  }

  await redisClient.zIncrBy('vote:results', 1, option);
  
  // Enregistrement de l'historique des votes dans une Redis LIST
  // Redis LIST (vote:history) : structure idéale pour maintenir un historique chronologique
  // LPUSH ajoute l'élément au début de la liste (vote le plus récent en premier)
  // Permet un accès rapide aux derniers votes et une évolution temporelle pour statistiques/graphiques
  await redisClient.lPush(
    'vote:history',
    JSON.stringify({
      option,
      timestamp: Date.now()
    })
  );

  res.json({ message: 'Vote registered successfully' });
});

// Get results (ranking)
app.get('/results', async (req, res) => {
  const results = await redisClient.zRangeWithScores(
    'vote:results',
    0,
    -1,
    { REV: true }
  );
  res.json(results);
});

// Get vote history
app.get('/history', async (req, res) => {
  // Récupération des 100 derniers votes depuis la Redis LIST
  // LRANGE 0 99 : récupère les 100 premiers éléments (les plus récents grâce à LPUSH)
  // Les éléments sont stockés sous forme de chaînes JSON, conversion nécessaire
  const historyRaw = await redisClient.lRange('vote:history', 0, 99);
  
  const history = historyRaw.map(item => JSON.parse(item));
  
  res.json(history);
});

// Simulate votes (demo mode)
app.post('/simulate', async (req, res) => {
  // Récupération des options de vote depuis Redis
  const options = await redisClient.hGetAll('vote:options');
  const optionKeys = Object.keys(options);
  
  if (optionKeys.length === 0) {
    return res.status(400).json({ error: 'No voting options available' });
  }
  
  const numberOfVotes = 100;
  
  // Fonction helper pour ajouter un délai entre les votes (simulation temps réel)
  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  
  // Simulation de 100 votes avec délai entre chaque vote
  // Cette boucle séquentielle permet d'observer l'évolution progressive des résultats
  for (let i = 0; i < numberOfVotes; i++) {
    // Sélection aléatoire d'une option parmi celles disponibles
    const randomOption = optionKeys[Math.floor(Math.random() * optionKeys.length)];
    
    // Incrémentation du score dans le Sorted Set (comme un vote réel)
    await redisClient.zIncrBy('vote:results', 1, randomOption);
    
    // Enregistrement dans l'historique avec timestamp
    await redisClient.lPush(
      'vote:history',
      JSON.stringify({
        option: randomOption,
        timestamp: Date.now()
      })
    );
    
    // Délai aléatoire entre 20 et 50ms pour simuler un comportement réaliste
    // Permet d'observer l'évolution progressive et de tester les performances Redis
    await delay(20 + Math.random() * 30);
  }
  
  res.json({
    message: 'Simulation completed',
    votes: numberOfVotes
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
});