const SUPABASE_URL = 'https://igmltwjfapfjwhwhsfep.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlnbWx0d2pmYXBmandod2hzZmVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNzU2MzYsImV4cCI6MjA4ODc1MTYzNn0.rhtPDdXdGQz16FcXa3t84f_VY8PzyxUmDIOhdT3VuLA';

// Initialize Supabase client
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ============================================
// MAP INITIALIZATION
// ============================================

// Initialize map centered on Manila
const map = L.map('map').setView([14.5995, 120.9842], 10);

// Add OpenStreetMap tile layer
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

// ============================================
// LEAFLET.DRAW SETUP
// ============================================

// Add draw control with only marker tool enabled
const drawControl = new L.Control.Draw({
  draw: {
    marker: true,
    polygon: false,
    circle: false,
    polyline: false,
    rectangle: false
  },
  edit: false
});
map.addControl(drawControl);

// Variable to track temporary marker
let tempMarker = null;

// ============================================
// READ: Load Markers from Database
// ============================================

async function loadMarkers() {
  // Clear existing markers (keep tile layer)
  map.eachLayer((layer) => {
    if (layer instanceof L.Marker) {
      map.removeLayer(layer);
    }
  });

  // Fetch all locations from Supabase
  const { data, error } = await supabaseClient
    .from('locations')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error loading markers:', error);
    alert('Failed to load locations. Please try again.');
    return;
  }

  // Create markers for each location
  data.forEach((location) => {
    const marker = L.marker([location.lat, location.lng]).addTo(map);
    
    marker.bindPopup(`
      <strong>${location.name}</strong><br>
      ${location.description || 'No description'}
    `);
  });

  // Update location count
  document.getElementById('locationCount').textContent = 
    `Showing ${data.length} location${data.length !== 1 ? 's' : ''}`;

  console.log(`Loaded ${data.length} locations`);
}

// ============================================
// CREATE: Handle Drawing New Marker
// ============================================

map.on('draw:created', (e) => {
  // Remove existing temp marker if any
  if (tempMarker) {
    map.removeLayer(tempMarker);
  }

  // Add new marker to map
  tempMarker = e.layer.addTo(map);

  // Get coordinates and populate form
  const { lat, lng } = tempMarker.getLatLng();
  document.getElementById('lat').value = lat;
  document.getElementById('lng').value = lng;

  // Show form
  document.getElementById('pinForm').classList.remove('hidden');
});

// ============================================
// CREATE: Form Submission
// ============================================

document.getElementById('pinForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  // Get form values
  const name = document.getElementById('name').value;
  const description = document.getElementById('description').value;
  const lat = parseFloat(document.getElementById('lat').value);
  const lng = parseFloat(document.getElementById('lng').value);

  // Insert to Supabase
  const { error } = await supabaseClient
    .from('locations')
    .insert([{ name, description, lat, lng }]);

  if (error) {
    alert('Error saving: ' + error.message);
    
    // Remove temp marker on error
    if (tempMarker) {
      map.removeLayer(tempMarker);
      tempMarker = null;
    }
  } else {
    alert('Location saved successfully!');
    
    // Reset form and hide
    document.getElementById('pinForm').classList.add('hidden');
    document.getElementById('pinForm').reset();
    tempMarker = null;

    // Reload markers to show new one
    loadMarkers();
  }
});

// ============================================
// CANCEL: Hide Form and Remove Temp Marker
// ============================================

document.getElementById('cancelBtn').addEventListener('click', () => {
  if (tempMarker) {
    map.removeLayer(tempMarker);
    tempMarker = null;
  }
  
  document.getElementById('pinForm').classList.add('hidden');
  document.getElementById('pinForm').reset();
});

// ============================================
// EVENT LISTENERS
// ============================================

// Refresh button
document.getElementById('refreshBtn').addEventListener('click', loadMarkers);

// ============================================
// INITIAL LOAD
// ============================================

// Load markers when page loads
loadMarkers();