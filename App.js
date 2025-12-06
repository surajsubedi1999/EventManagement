import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  FlatList, 
  Alert, 
  ScrollView,
  StyleSheet,
  Modal,
  Image,
  RefreshControl,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { auth, db } from './firebase';

// Firebase imports
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut 
} from "firebase/auth";
import { 
  collection, 
  getDocs, 
  addDoc, 
  doc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
  query,
  orderBy,
  setDoc
} from "firebase/firestore";

// Sample event data
const SAMPLE_EVENTS = [
  {
    title: "Tech Conference 2024",
    description: "Annual technology conference with industry leaders discussing the future of AI, blockchain, and cloud computing.",
    date: "2024-04-15",
    time: "09:00",
    location: "Convention Center, New York",
    category: "Technology",
    price: 199,
    capacity: 500,
    imageUrl: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400"
  },
  {
    title: "Jazz Night Live",
    description: "Experience an unforgettable evening of smooth jazz with world-renowned musicians.",
    date: "2024-04-20",
    time: "19:30",
    location: "Blue Note Jazz Club, Chicago",
    category: "Music",
    price: 45,
    capacity: 150,
    imageUrl: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400"
  },
  {
    title: "Food Festival",
    description: "Taste cuisine from 50+ countries at this international food festival.",
    date: "2024-04-25",
    time: "11:00",
    location: "Central Park, New York",
    category: "Food",
    price: 25,
    capacity: 1000,
    imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400"
  },
  {
    title: "Yoga & Meditation Retreat",
    description: "Weekend retreat focusing on mindfulness, yoga, and stress relief techniques.",
    date: "2024-05-05",
    time: "08:00",
    location: "Mountain Resort, Colorado",
    category: "Wellness",
    price: 299,
    capacity: 50,
    imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400"
  },
  {
    title: "Startup Pitch Competition",
    description: "Early-stage startups pitch to top Silicon Valley investors.",
    date: "2024-05-10",
    time: "14:00",
    location: "Business Innovation Hub, San Francisco",
    category: "Business",
    price: 0,
    capacity: 200,
    imageUrl: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=400"
  },
  {
    title: "Modern Art Exhibition",
    description: "Contemporary art exhibition featuring emerging artists from around the world.",
    date: "2024-05-15",
    time: "10:00",
    location: "Modern Art Gallery, Los Angeles",
    category: "Art",
    price: 20,
    capacity: 300,
    imageUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=400"
  },
  {
    title: "City Marathon 2024",
    description: "Annual charity marathon running through downtown. All proceeds go to local charities.",
    date: "2024-05-20",
    time: "07:00",
    location: "City Streets, Boston",
    category: "Sports",
    price: 50,
    capacity: 5000,
    imageUrl: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400"
  },
  {
    title: "Science & Innovation Fair",
    description: "Student science projects competition with prizes for innovation.",
    date: "2024-05-25",
    time: "09:30",
    location: "MIT Campus, Cambridge",
    category: "Education",
    price: 0,
    capacity: 400,
    imageUrl: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400"
  },
  {
    title: "Comedy Night Special",
    description: "Stand-up comedy show featuring award-winning comedians.",
    date: "2024-06-01",
    time: "20:00",
    location: "Comedy Cellar, New York",
    category: "Entertainment",
    price: 35,
    capacity: 250,
    imageUrl: "https://images.unsplash.com/photo-1547592180-85f173990554?w=400"
  },
  {
    title: "AI & Machine Learning Workshop",
    description: "Hands-on workshop covering fundamentals of AI and ML with practical examples.",
    date: "2024-06-05",
    time: "13:00",
    location: "Tech Institute, Seattle",
    category: "Technology",
    price: 99,
    capacity: 100,
    imageUrl: "https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400"
  }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState('auth');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [events, setEvents] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Initialize data on app start
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        await initializeData();
        await loadEvents();
        await loadFavorites(user.uid);
        setScreen('events');
      } else {
        setScreen('auth');
      }
    });
    return unsubscribe;
  }, []);

  // Initialize Firebase data
  const initializeData = async () => {
    try {
      const eventsSnapshot = await getDocs(collection(db, 'events'));
      if (eventsSnapshot.size < 10) {
        for (const eventData of SAMPLE_EVENTS) {
          const eventWithUser = {
            ...eventData,
            createdBy: auth.currentUser?.uid || 'system',
            organizerName: auth.currentUser?.email?.split('@')[0] || 'Organizer',
            attendees: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await addDoc(collection(db, 'events'), eventWithUser);
        }
        console.log('Sample events initialized');
      }
    } catch (error) {
      console.error('Error initializing data:', error);
    }
  };

  // Load events from Firestore
  const loadEvents = async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'events'), orderBy('date'));
      const snapshot = await getDocs(q);
      const eventsData = [];
      snapshot.forEach((doc) => {
        eventsData.push({ id: doc.id, ...doc.data() });
      });
      setEvents(eventsData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load events: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Load user favorites
  const loadFavorites = async (userId) => {
    try {
      const userFavoritesRef = doc(db, 'favorites', userId);
      const favoritesDoc = await getDoc(userFavoritesRef);
      if (favoritesDoc.exists()) {
        setFavorites(favoritesDoc.data().eventIds || []);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  // Toggle favorite
  const toggleFavorite = async (eventId) => {
    if (!user) return;
    
    try {
      const userFavoritesRef = doc(db, 'favorites', user.uid);
      const favoritesDoc = await getDoc(userFavoritesRef);
      
      let newFavorites = [...favorites];
      if (newFavorites.includes(eventId)) {
        newFavorites = newFavorites.filter(id => id !== eventId);
        Alert.alert('Removed', 'Event removed from favorites');
      } else {
        newFavorites.push(eventId);
        Alert.alert('Added', 'Event added to favorites');
      }
      
      await setDoc(userFavoritesRef, { eventIds: newFavorites });
      setFavorites(newFavorites);
    } catch (error) {
      Alert.alert('Error', 'Failed to update favorites: ' + error.message);
    }
  };

  // Check if event is favorite
  const isFavorite = (eventId) => {
    return favorites.includes(eventId);
  };

  // Sign out
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setScreen('auth');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // ========== AUTH SCREEN ==========
const AuthScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validateForm = () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return false;
    }

    if (!isLogin) {
      if (password !== confirmPassword) {
        Alert.alert('Error', 'Passwords do not match');
        return false;
      }
    }

    return true;
  };

  const handleAuth = async () => {
    if (!validateForm()) return;

    setAuthLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={styles.authContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.authHeader}>
            <Text style={styles.authTitle}>Event Organizer</Text>
            <Text style={styles.authSubtitle}>
              {isLogin ? 'Sign in to manage events' : 'Create your account'}
            </Text>
          </View>
          
          <View style={styles.authCard}>
            <Text style={styles.authCardTitle}>
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </Text>
            
            {/* Email Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!authLoading}
                importantForAutofill="no"
              />
            </View>
            
            {/* Password Input - FIXED VERSION */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  editable={!authLoading}
                  importantForAutofill="no"
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                />
                <TouchableOpacity 
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                >
                  <Text style={styles.eyeIcon}>
                    {showPassword ? '🙈' : '👁️'}
                  </Text>
                </TouchableOpacity>
              </View>
              {!isLogin && (
                <Text style={styles.passwordHint}>
                  Minimum 6 characters
                </Text>
              )}
            </View>
            
            {/* Confirm Password Input (only for sign up) */}
            {!isLogin && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Confirm Password</Text>
                <View style={styles.passwordWrapper}>
                  <TextInput
                    style={styles.passwordInput}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    editable={!authLoading}
                    importantForAutofill="no"
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                  />
                  <TouchableOpacity 
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeButton}
                  >
                    <Text style={styles.eyeIcon}>
                      {showConfirmPassword ? '🙈' : '👁️'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            
            {/* Sign In/Up Button */}
            <TouchableOpacity 
              style={[styles.authButton, authLoading && styles.buttonDisabled]}
              onPress={handleAuth}
              disabled={authLoading}
            >
              {authLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.authButtonText}>
                  {isLogin ? 'Sign In' : 'Sign Up'}
                </Text>
              )}
            </TouchableOpacity>
            
            {/* Switch between Login and Sign Up */}
            <TouchableOpacity 
              onPress={() => setIsLogin(!isLogin)}
              style={styles.switchButton}
              disabled={authLoading}
            >
              <Text style={styles.switchText}>
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <Text style={styles.switchHighlight}>
                  {isLogin ? 'Sign Up' : 'Sign In'}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* Test Credentials */}
          <View style={styles.testCredentials}>
            <Text style={styles.testTitle}>Test Account</Text>
            <View style={styles.testRow}>
              <View style={styles.testColumn}>
                <Text style={styles.testLabel}>Email:</Text>
                <Text style={styles.testValue}>test@test.com</Text>
              </View>
              <View style={styles.testColumn}>
                <Text style={styles.testLabel}>Password:</Text>
                <Text style={styles.testValue}>123456</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.testButton}
              onPress={() => {
                setEmail('test@test.com');
                setPassword('123456');
                if (!isLogin) {
                  setConfirmPassword('123456');
                }
              }}
            >
              <Text style={styles.testButtonText}>Fill Test Credentials</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

  // ========== EVENT LIST SCREEN ==========
  const EventListScreen = () => {
    const renderEventItem = ({ item }) => (
      <TouchableOpacity 
        style={styles.eventCard}
        onPress={() => {
          setSelectedEvent(item);
          setScreen('detail');
        }}
        activeOpacity={0.7}
      >
        <View style={styles.eventImageContainer}>
          <Image 
            source={{ uri: item.imageUrl || 'https://via.placeholder.com/400x200' }} 
            style={styles.eventImage}
          />
          <View style={styles.eventCategoryTag}>
            <Text style={styles.eventCategoryText}>{item.category}</Text>
          </View>
        </View>
        
        <View style={styles.eventContent}>
          <View style={styles.eventHeader}>
            <Text style={styles.eventTitle} numberOfLines={1}>{item.title}</Text>
            <TouchableOpacity 
              onPress={() => toggleFavorite(item.id)}
              style={styles.favoriteButton}
            >
              <Text style={styles.favoriteIcon}>
                {isFavorite(item.id) ? '❤️' : '🤍'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <Text style={styles.eventDescription} numberOfLines={2}>
            {item.description}
          </Text>
          
          <View style={styles.eventDetails}>
            <View style={styles.eventDetailRow}>
              <Text style={styles.eventDetailIcon}>📅</Text>
              <Text style={styles.eventDetailText}>{item.date} • {item.time}</Text>
            </View>
            <View style={styles.eventDetailRow}>
              <Text style={styles.eventDetailIcon}>📍</Text>
              <Text style={styles.eventDetailText} numberOfLines={1}>{item.location}</Text>
            </View>
          </View>
          
          <View style={styles.eventFooter}>
            <Text style={[
              styles.eventPrice,
              item.price === 0 && styles.freePrice
            ]}>
              {item.price === 0 ? 'FREE' : `$${item.price}`}
            </Text>
            <Text style={styles.eventCapacity}>
              {item.capacity} spots
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Upcoming Events</Text>
            <View style={styles.headerButtons}>
              <TouchableOpacity 
                onPress={() => setScreen('favorites')}
                style={styles.headerIconButton}
              >
                <View style={styles.favoriteButtonContainer}>
                  <Text style={styles.headerIcon}>❤️</Text>
                  {favorites.length > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{favorites.length}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => setScreen('new')}
                style={styles.headerIconButton}
              >
                <Text style={styles.headerIcon}>➕</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={handleSignOut}
                style={styles.headerIconButton}
              >
                <Text style={styles.headerIcon}>🚪</Text>
              </TouchableOpacity>
            </View>
          </View>

          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color="#2196F3" />
              <Text style={styles.loadingText}>Loading events...</Text>
            </View>
          ) : (
            <FlatList
              data={events}
              renderItem={renderEventItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContainer}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={async () => {
                    setRefreshing(true);
                    await loadEvents();
                    setRefreshing(false);
                  }}
                  colors={['#2196F3']}
                />
              }
              ListEmptyComponent={
                <View style={styles.centerContainer}>
                  <Text style={styles.emptyText}>No events available</Text>
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => setScreen('new')}
                  >
                    <Text style={styles.primaryButtonText}>Create First Event</Text>
                  </TouchableOpacity>
                </View>
              }
              ListHeaderComponent={
                <View style={styles.statsContainer}>
                  <Text style={styles.statsText}>
                    {events.length} events • {favorites.length} favorites
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </SafeAreaView>
    );
  };

  // ========== EVENT DETAIL SCREEN ==========
  const EventDetailScreen = () => {
    const [event, setEvent] = useState(selectedEvent);
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
      loadEventDetails();
    }, []);

    const loadEventDetails = async () => {
      if (!selectedEvent?.id) return;
      
      try {
        setDetailLoading(true);
        const eventDoc = await getDoc(doc(db, 'events', selectedEvent.id));
        if (eventDoc.exists()) {
          setEvent({ id: eventDoc.id, ...eventDoc.data() });
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to load event details');
      } finally {
        setDetailLoading(false);
      }
    };

    const handleDelete = () => {
      Alert.alert(
        'Delete Event',
        'Are you sure you want to delete this event? This action cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteDoc(doc(db, 'events', event.id));
                Alert.alert('Success', 'Event deleted successfully');
                setScreen('events');
                loadEvents();
              } catch (error) {
                Alert.alert('Error', error.message);
              }
            }
          }
        ]
      );
    };

    if (!event || detailLoading) {
      return (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.container}>
            <View style={styles.header}>
              <TouchableOpacity 
                onPress={() => setScreen('events')}
                style={styles.backButton}
              >
                <Text style={styles.backButtonText}>← Back</Text>
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Event Details</Text>
              <View style={styles.headerPlaceholder} />
            </View>
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color="#2196F3" />
            </View>
          </View>
        </SafeAreaView>
      );
    }

    const isOwner = event.createdBy === user?.uid;

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity 
              onPress={() => setScreen('events')}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Event Details</Text>
            <View style={styles.headerPlaceholder} />
          </View>

          <ScrollView style={styles.detailContainer} showsVerticalScrollIndicator={false}>
            <Image 
              source={{ uri: event.imageUrl || 'https://via.placeholder.com/400x200' }} 
              style={styles.detailImage}
            />
            
            <View style={styles.detailContent}>
              <View style={styles.detailHeader}>
                <Text style={styles.detailTitle}>{event.title}</Text>
                <TouchableOpacity 
                  onPress={() => toggleFavorite(event.id)}
                  style={styles.favoriteButton}
                >
                  <Text style={styles.detailFavoriteIcon}>
                    {isFavorite(event.id) ? '❤️' : '🤍'}
                  </Text>
                </TouchableOpacity>
              </View>
              
              <Text style={styles.detailCategory}>{event.category}</Text>
              
              <Text style={styles.detailDescription}>{event.description}</Text>
              
              <View style={styles.detailInfoContainer}>
                <View style={styles.detailInfoRow}>
                  <View style={styles.detailInfoIcon}>
                    <Text>📅</Text>
                  </View>
                  <View style={styles.detailInfoContent}>
                    <Text style={styles.detailInfoLabel}>Date & Time</Text>
                    <Text style={styles.detailInfoValue}>{event.date} at {event.time}</Text>
                  </View>
                </View>
                
                <View style={styles.detailInfoRow}>
                  <View style={styles.detailInfoIcon}>
                    <Text>📍</Text>
                  </View>
                  <View style={styles.detailInfoContent}>
                    <Text style={styles.detailInfoLabel}>Location</Text>
                    <Text style={styles.detailInfoValue}>{event.location}</Text>
                  </View>
                </View>
                
                <View style={styles.detailInfoRow}>
                  <View style={styles.detailInfoIcon}>
                    <Text>👤</Text>
                  </View>
                  <View style={styles.detailInfoContent}>
                    <Text style={styles.detailInfoLabel}>Organizer</Text>
                    <Text style={styles.detailInfoValue}>{event.organizerName}</Text>
                  </View>
                </View>
                
                <View style={styles.detailInfoRow}>
                  <View style={styles.detailInfoIcon}>
                    <Text>💰</Text>
                  </View>
                  <View style={styles.detailInfoContent}>
                    <Text style={styles.detailInfoLabel}>Price</Text>
                    <Text style={[
                      styles.detailInfoValue,
                      event.price === 0 && styles.freePrice
                    ]}>
                      {event.price === 0 ? 'FREE ENTRY' : `$${event.price}`}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.detailInfoRow}>
                  <View style={styles.detailInfoIcon}>
                    <Text>👥</Text>
                  </View>
                  <View style={styles.detailInfoContent}>
                    <Text style={styles.detailInfoLabel}>Capacity</Text>
                    <Text style={styles.detailInfoValue}>{event.capacity} attendees</Text>
                  </View>
                </View>
              </View>
              
              {isOwner && (
                <View style={styles.ownerActions}>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.editButton]}
                    onPress={() => {
                      setSelectedEvent(event);
                      setScreen('new');
                    }}
                  >
                    <Text style={styles.actionButtonText}>Edit Event</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={handleDelete}
                  >
                    <Text style={styles.actionButtonText}>Delete Event</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  };

  // ========== NEW EVENT SCREEN ==========
  const NewEventScreen = () => {
    const [title, setTitle] = useState(selectedEvent?.title || '');
    const [description, setDescription] = useState(selectedEvent?.description || '');
    const [date, setDate] = useState(selectedEvent?.date || '');
    const [time, setTime] = useState(selectedEvent?.time || '');
    const [location, setLocation] = useState(selectedEvent?.location || '');
    const [category, setCategory] = useState(selectedEvent?.category || '');
    const [price, setPrice] = useState(selectedEvent?.price?.toString() || '');
    const [capacity, setCapacity] = useState(selectedEvent?.capacity?.toString() || '');
    const [imageUrl, setImageUrl] = useState(selectedEvent?.imageUrl || '');
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const categories = [
      'Technology', 'Music', 'Food', 'Wellness', 'Business',
      'Art', 'Sports', 'Education', 'Entertainment', 'Science'
    ];

    const validateEventForm = () => {
      if (!title.trim()) {
        Alert.alert('Error', 'Please enter event title');
        return false;
      }
      if (!description.trim()) {
        Alert.alert('Error', 'Please enter event description');
        return false;
      }
      if (!date.trim()) {
        Alert.alert('Error', 'Please enter event date (YYYY-MM-DD)');
        return false;
      }
      if (!time.trim()) {
        Alert.alert('Error', 'Please enter event time (HH:MM)');
        return false;
      }
      if (!location.trim()) {
        Alert.alert('Error', 'Please enter event location');
        return false;
      }
      if (!category) {
        Alert.alert('Error', 'Please select event category');
        return false;
      }
      if (!price.trim()) {
        Alert.alert('Error', 'Please enter event price');
        return false;
      }
      if (!capacity.trim()) {
        Alert.alert('Error', 'Please enter event capacity');
        return false;
      }

      const priceNum = parseFloat(price);
      if (isNaN(priceNum) || priceNum < 0) {
        Alert.alert('Error', 'Please enter a valid price (0 or greater)');
        return false;
      }

      const capacityNum = parseInt(capacity);
      if (isNaN(capacityNum) || capacityNum <= 0) {
        Alert.alert('Error', 'Please enter a valid capacity (greater than 0)');
        return false;
      }

      return true;
    };

    const handleSubmit = async () => {
      if (!validateEventForm()) return;

      setSubmitting(true);
      try {
        const eventData = {
          title: title.trim(),
          description: description.trim(),
          date: date.trim(),
          time: time.trim(),
          location: location.trim(),
          category,
          price: parseFloat(price),
          capacity: parseInt(capacity),
          imageUrl: imageUrl.trim() || 'https://via.placeholder.com/400x200',
          createdBy: user.uid,
          organizerName: user.email?.split('@')[0] || 'Organizer',
          attendees: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        if (selectedEvent) {
          await updateDoc(doc(db, 'events', selectedEvent.id), eventData);
          Alert.alert('Success', 'Event updated successfully!');
        } else {
          await addDoc(collection(db, 'events'), eventData);
          Alert.alert('Success', 'Event created successfully!');
        }

        setScreen('events');
        loadEvents();
        setSelectedEvent(null);
      } catch (error) {
        Alert.alert('Error', 'Failed to save event: ' + error.message);
      } finally {
        setSubmitting(false);
      }
    };

    const handleCancel = () => {
      setScreen('events');
      setSelectedEvent(null);
    };

    return (
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.header}>
            <TouchableOpacity 
              onPress={handleCancel}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {selectedEvent ? 'Edit Event' : 'Create Event'}
            </Text>
            <View style={styles.headerPlaceholder} />
          </View>

          <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.form}>
              <Text style={styles.formLabel}>Event Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter event title"
                value={title}
                onChangeText={setTitle}
                editable={!submitting}
              />

              <Text style={styles.formLabel}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter event description"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={4}
                editable={!submitting}
              />

              <View style={styles.row}>
                <View style={styles.column}>
                  <Text style={styles.formLabel}>Date *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="YYYY-MM-DD"
                    value={date}
                    onChangeText={setDate}
                    editable={!submitting}
                  />
                </View>
                <View style={[styles.column, { marginLeft: 10 }]}>
                  <Text style={styles.formLabel}>Time *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="HH:MM"
                    value={time}
                    onChangeText={setTime}
                    editable={!submitting}
                  />
                </View>
              </View>

              <Text style={styles.formLabel}>Location *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter event location"
                value={location}
                onChangeText={setLocation}
                editable={!submitting}
              />

              <Text style={styles.formLabel}>Category *</Text>
              <TouchableOpacity 
                style={styles.input}
                onPress={() => setShowCategoryModal(true)}
                disabled={submitting}
              >
                <Text style={category ? {} : { color: '#999' }}>
                  {category || 'Select Category'}
                </Text>
              </TouchableOpacity>

              <View style={styles.row}>
                <View style={styles.column}>
                  <Text style={styles.formLabel}>Price ($) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    value={price}
                    onChangeText={setPrice}
                    keyboardType="decimal-pad"
                    editable={!submitting}
                  />
                </View>
                <View style={[styles.column, { marginLeft: 10 }]}>
                  <Text style={styles.formLabel}>Capacity *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="100"
                    value={capacity}
                    onChangeText={setCapacity}
                    keyboardType="number-pad"
                    editable={!submitting}
                  />
                </View>
              </View>

              <Text style={styles.formLabel}>Image URL (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://example.com/image.jpg"
                value={imageUrl}
                onChangeText={setImageUrl}
                editable={!submitting}
              />

              <TouchableOpacity 
                style={[styles.primaryButton, submitting && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {selectedEvent ? 'Update Event' : 'Create Event'}
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.secondaryButton}
                onPress={handleCancel}
                disabled={submitting}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <Modal
            visible={showCategoryModal}
            transparent
            animationType="slide"
          >
            <SafeAreaView style={styles.modalOverlay}>
              <View style={styles.modalContainer}>
                <Text style={styles.modalTitle}>Select Category</Text>
                <ScrollView>
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.modalOption,
                        category === cat && styles.modalOptionSelected
                      ]}
                      onPress={() => {
                        setCategory(cat);
                        setShowCategoryModal(false);
                      }}
                    >
                      <Text style={[
                        styles.modalOptionText,
                        category === cat && styles.modalOptionTextSelected
                      ]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={() => setShowCategoryModal(false)}
                >
                  <Text style={styles.modalCloseText}>Close</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Modal>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  };

  // ========== FAVORITES SCREEN ==========
  const FavoritesScreen = () => {
    const favoriteEvents = events.filter(event => favorites.includes(event.id));

    const handleClearAll = () => {
      if (favoriteEvents.length === 0) {
        Alert.alert('Info', 'No favorites to clear');
        return;
      }

      Alert.alert(
        'Clear All Favorites',
        'Are you sure you want to remove all events from favorites?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Clear All',
            style: 'destructive',
            onPress: async () => {
              try {
                const userFavoritesRef = doc(db, 'favorites', user.uid);
                await setDoc(userFavoritesRef, { eventIds: [] });
                setFavorites([]);
                Alert.alert('Success', 'All favorites cleared');
              } catch (error) {
                Alert.alert('Error', 'Failed to clear favorites');
              }
            }
          }
        ]
      );
    };

    const removeFavorite = (eventId) => {
      toggleFavorite(eventId);
    };

    const renderFavoriteItem = ({ item }) => (
      <TouchableOpacity 
        style={styles.eventCard}
        onPress={() => {
          setSelectedEvent(item);
          setScreen('detail');
        }}
        activeOpacity={0.7}
      >
        <View style={styles.eventImageContainer}>
          <Image 
            source={{ uri: item.imageUrl || 'https://via.placeholder.com/400x200' }} 
            style={styles.eventImage}
          />
          <TouchableOpacity 
            style={styles.removeFavoriteButton}
            onPress={() => removeFavorite(item.id)}
          >
            <Text style={styles.removeFavoriteIcon}>❌</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.eventContent}>
          <Text style={styles.eventTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.eventDescription} numberOfLines={2}>
            {item.description}
          </Text>
          
          <View style={styles.eventDetails}>
            <View style={styles.eventDetailRow}>
              <Text style={styles.eventDetailIcon}>📅</Text>
              <Text style={styles.eventDetailText}>{item.date} • {item.time}</Text>
            </View>
            <View style={styles.eventDetailRow}>
              <Text style={styles.eventDetailIcon}>📍</Text>
              <Text style={styles.eventDetailText} numberOfLines={1}>{item.location}</Text>
            </View>
          </View>
          
          <View style={styles.eventFooter}>
            <Text style={[
              styles.eventPrice,
              item.price === 0 && styles.freePrice
            ]}>
              {item.price === 0 ? 'FREE' : `$${item.price}`}
            </Text>
            <Text style={styles.eventCategory}>{item.category}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity 
              onPress={() => setScreen('events')}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Favorites</Text>
            <TouchableOpacity 
              onPress={handleClearAll}
              style={styles.clearAllButton}
              disabled={favoriteEvents.length === 0}
            >
              <Text style={[
                styles.clearAllText,
                favoriteEvents.length === 0 && styles.clearAllDisabled
              ]}>
                Clear All
              </Text>
            </TouchableOpacity>
          </View>

          {favoriteEvents.length === 0 ? (
            <View style={styles.centerContainer}>
              <Text style={styles.emptyEmoji}>❤️</Text>
              <Text style={styles.emptyText}>No favorites yet</Text>
              <Text style={styles.emptySubtext}>
                Tap the heart icon on events to add them here
              </Text>
              <TouchableOpacity 
                style={styles.primaryButton}
                onPress={() => setScreen('events')}
              >
                <Text style={styles.primaryButtonText}>Browse Events</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={favoriteEvents}
              renderItem={renderFavoriteItem}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContainer}
              ListHeaderComponent={
                <View style={styles.statsContainer}>
                  <Text style={styles.statsText}>
                    {favoriteEvents.length} favorite events
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </SafeAreaView>
    );
  };

  // ========== RENDER SCREENS ==========
  if (!user || screen === 'auth') return <AuthScreen />;
  if (screen === 'events') return <EventListScreen />;
  if (screen === 'detail') return <EventDetailScreen />;
  if (screen === 'new') return <NewEventScreen />;
  if (screen === 'favorites') return <FavoritesScreen />;

  return null;
}

// ========== STYLES ==========
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  
    // Add these to your existing styles or replace the auth-related styles:

// Auth Styles
authContainer: {
  flexGrow: 1,
  justifyContent: 'center',
  padding: 24,
  backgroundColor: '#f8f9fa',
},
authHeader: {
  alignItems: 'center',
  marginBottom: 40,
},
authTitle: {
  fontSize: 36,
  fontWeight: '800',
  color: '#2c3e50',
  marginBottom: 8,
},
authSubtitle: {
  fontSize: 16,
  color: '#7f8c8d',
  textAlign: 'center',
},
authCard: {
  backgroundColor: 'white',
  borderRadius: 16,
  padding: 24,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.1,
  shadowRadius: 8,
  elevation: 4,
  marginBottom: 24,
},
authCardTitle: {
  fontSize: 24,
  fontWeight: '700',
  textAlign: 'center',
  marginBottom: 24,
  color: '#2c3e50',
},
inputContainer: {
  marginBottom: 20,
},
inputLabel: {
  fontSize: 14,
  fontWeight: '600',
  color: '#555',
  marginBottom: 8,
},
input: {
  backgroundColor: 'white',
  borderWidth: 1,
  borderColor: '#ddd',
  borderRadius: 12,
  padding: 16,
  fontSize: 16,
  color: '#333',
  height: 50,
},
passwordWrapper: {
  flexDirection: 'row',
  alignItems: 'center',
  borderWidth: 1,
  borderColor: '#ddd',
  borderRadius: 12,
  backgroundColor: 'white',
  height: 50,
},
passwordInput: {
  flex: 1,
  padding: 16,
  fontSize: 16,
  color: '#333',
  height: 48,
},
eyeButton: {
  paddingHorizontal: 16,
  height: 50,
  justifyContent: 'center',
},
eyeIcon: {
  fontSize: 20,
},
passwordHint: {
  fontSize: 12,
  color: '#7f8c8d',
  marginTop: 4,
  marginLeft: 4,
},
authButton: {
  backgroundColor: '#3498db',
  borderRadius: 12,
  padding: 16,
  alignItems: 'center',
  marginTop: 20,
  height: 50,
  justifyContent: 'center',
},
authButtonText: {
  color: 'white',
  fontSize: 16,
  fontWeight: '700',
},
buttonDisabled: {
  backgroundColor: '#bdc3c7',
},
switchButton: {
  marginTop: 20,
  alignItems: 'center',
  paddingVertical: 10,
},
switchText: {
  color: '#666',
  fontSize: 16,
  textAlign: 'center',
},
switchHighlight: {
  color: '#3498db',
  fontWeight: '600',
},
testCredentials: {
  backgroundColor: 'rgba(52, 152, 219, 0.1)',
  borderRadius: 12,
  padding: 16,
  marginTop: 20,
},
testTitle: {
  fontSize: 14,
  fontWeight: '700',
  color: '#3498db',
  marginBottom: 12,
  textAlign: 'center',
},
testRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginBottom: 12,
},
testColumn: {
  flex: 1,
},
testLabel: {
  fontSize: 12,
  color: '#3498db',
  marginBottom: 4,
},
testValue: {
  fontSize: 14,
  color: '#3498db',
  fontWeight: '600',
},
testButton: {
  backgroundColor: 'rgba(52, 152, 219, 0.2)',
  borderRadius: 8,
  padding: 12,
  alignItems: 'center',
},
testButtonText: {
  color: '#3498db',
  fontSize: 14,
  fontWeight: '600',
},
  // ===== HEADER STYLES =====
  header: {
    backgroundColor: 'white',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
    minHeight: 60,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    textAlign: 'center',
    flex: 1,
    marginHorizontal: 10,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconButton: {
    padding: 8,
    marginLeft: 4,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIcon: {
    fontSize: 22,
  },
  backButton: {
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  backButtonText: {
    fontSize: 16,
    color: '#3498db',
    fontWeight: '600',
  },
  headerPlaceholder: {
    width: 44,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#e74c3c',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  favoriteButtonContainer: {
    position: 'relative',
  },
  
  // ===== EVENT CARD STYLES =====
  listContainer: {
    padding: 16,
  },
  eventCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventImageContainer: {
    position: 'relative',
    height: 180,
  },
  eventImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  eventCategoryTag: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(52, 152, 219, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  eventCategoryText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  eventContent: {
    padding: 16,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    flex: 1,
    marginRight: 8,
  },
  favoriteButton: {
    padding: 4,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoriteIcon: {
    fontSize: 22,
  },
  eventDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  eventDetails: {
    marginBottom: 12,
  },
  eventDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  eventDetailIcon: {
    marginRight: 8,
    fontSize: 14,
  },
  eventDetailText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  eventFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2ecc71',
  },
  freePrice: {
    color: '#e74c3c',
  },
  eventCapacity: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  eventCategory: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 15,
  },
  
  // ===== DETAIL SCREEN STYLES =====
  detailContainer: {
    flex: 1,
  },
  detailImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  detailContent: {
    padding: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  detailTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#2c3e50',
    flex: 1,
    marginRight: 12,
  },
  detailFavoriteIcon: {
    fontSize: 28,
  },
  detailCategory: {
    fontSize: 16,
    color: '#3498db',
    fontWeight: '600',
    marginBottom: 16,
  },
  detailDescription: {
    fontSize: 16,
    color: '#555',
    lineHeight: 24,
    marginBottom: 24,
  },
  detailInfoContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  detailInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailInfoIcon: {
    width: 40,
    alignItems: 'center',
  },
  detailInfoContent: {
    flex: 1,
    marginLeft: 12,
  },
  detailInfoLabel: {
    fontSize: 12,
    color: '#95a5a6',
    marginBottom: 2,
  },
  detailInfoValue: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '600',
  },
  ownerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 6,
    minHeight: 44,
  },
  editButton: {
    backgroundColor: '#3498db',
  },
  deleteButton: {
    backgroundColor: '#e74c3c',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  
  // ===== FORM STYLES =====
  formContainer: {
    flex: 1,
  },
  form: {
    padding: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  column: {
    flex: 1,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  primaryButton: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 24,
  },
  secondaryButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  
  // ===== MODAL STYLES =====
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalOption: {
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    minHeight: 44,
    justifyContent: 'center',
  },
  modalOptionSelected: {
    backgroundColor: '#f8f9fa',
  },
  modalOptionText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#333',
  },
  modalOptionTextSelected: {
    color: '#3498db',
    fontWeight: '600',
  },
  modalClose: {
    padding: 18,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    minHeight: 44,
    justifyContent: 'center',
  },
  modalCloseText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#3498db',
    fontWeight: '600',
  },
  
  // ===== FAVORITES SCREEN =====
  clearAllButton: {
    padding: 8,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  clearAllText: {
    fontSize: 16,
    color: '#e74c3c',
    fontWeight: '600',
  },
  clearAllDisabled: {
    color: '#bdc3c7',
  },
  removeFavoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(231, 76, 60, 0.9)',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeFavoriteIcon: {
    color: 'white',
    fontSize: 18,
  },
  
  // ===== UTILITY STYLES =====
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7f8c8d',
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 16,
    color: '#bdc3c7',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  statsContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  statsText: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '600',
  },
});