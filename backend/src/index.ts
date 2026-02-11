import express from 'express';
import cors from 'cors';
import { fetchAllGatewayApiResources, getCurrentContext, getCurrentCluster } from './kubernetes.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for local development
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Get current Kubernetes context info
app.get('/api/context', (_req, res) => {
  try {
    const context = getCurrentContext();
    const cluster = getCurrentCluster();
    res.json({ context, cluster });
  } catch (error) {
    console.error('Error getting context:', error);
    res.status(500).json({ error: 'Failed to get Kubernetes context' });
  }
});

// Get all Gateway API resources
app.get('/api/resources', async (_req, res) => {
  try {
    const resources = await fetchAllGatewayApiResources();
    res.json(resources);
  } catch (error) {
    console.error('Error fetching resources:', error);
    res.status(500).json({ error: 'Failed to fetch Gateway API resources' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`Using Kubernetes context: ${getCurrentContext()}`);
});
