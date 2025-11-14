import { RAPID_API_KEY } from "@/constants";
import { logout } from "@/redux/slices/authSlice";
import axios from "axios"; // Import axios
import * as Location from "expo-location";
import { Redirect, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppDispatch, useAppSelector } from "../../redux/store";

interface Airport {
  presentation: {
    title: string;
    suggestionTitle: string;
    subtitle: string;
  };
  navigation: {
    entityId: string;
    entityType: string;
    localizedName: string;
    relevantFlightParams: {
      skyId: string;
      entityId: string;
      flightPlaceType: string;
      localizedName: string;
    };
    relevantHotelParams: {
      entityId: string;
      entityType: string;
      localizedName: string;
    };
  };
}

const AirportListingScreen = () => {
  const { user } = useAppSelector((state) => state.auth);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const router = useRouter();
  const dispatch = useAppDispatch();

  useEffect(() => {
    (async () => {
      if (!user) return;
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        Alert.alert(
          "Location Permission Denied",
          "Please enable location services to find nearby airports."
        );
        return;
      }
      setLoading(true);
      let currentLocation = await Location.getCurrentPositionAsync({});
      fetchNearbyAirports(
        currentLocation.coords.latitude,
        currentLocation.coords.longitude
      );
    })();
  }, [user]);

  const fetchNearbyAirports = async (lat: number, lng: number) => {
    try {
      const response = await axios.get(
        `https://sky-scrapper.p.rapidapi.com/api/v1/flights/getNearByAirports?lat=${lat}&lng=${lng}`,
        {
          headers: {
            "X-RapidAPI-Key": RAPID_API_KEY,
            "X-RapidAPI-Host": "sky-scrapper.p.rapidapi.com",
          },
        }
      );
      if (response.status == 200) {
        let airports = []
        const {current,nearby} = response.data.data
        if(current)
          airports.push(current)
        setAirports([...airports,...nearby]);
      }
    } catch (error) {
      console.error("Error fetching nearby airports:", error);
      setErrorMsg("Could not fetch nearby airports.");
      Alert.alert(
        "Error",
        "Failed to load nearby airports. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    router.push("/(auth)/LoginScreen");
  };

  if (!user) {
    return <Redirect href="/(auth)/LoginScreen" />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Welcome, {user?.name}!</Text>
        <Button title="Logout" onPress={handleLogout} />
      </View>
      <Text style={styles.subtitle}>Nearby Airports</Text>
      {loading ? (
        <View style={styles.centeredContent}>
          <ActivityIndicator size="large" color="#0000ff" />
        </View>
      ) : errorMsg ? (
        <View style={styles.centeredContent}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : airports.length > 0 ? (
        <FlatList
          data={airports}
          keyExtractor={(item) => item.navigation.entityId}
          renderItem={({ item }) => (
            <View style={styles.airportItem}>
              <Text style={styles.airportTitle}>{item.presentation.title}</Text>
              <Text style={styles.airportSubtitle}>
                {item.presentation.subtitle}
              </Text>
            </View>
          )}
        />
      ) : (
        <Text>No nearby airports found.</Text>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  centeredContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  airportItem: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    elevation: 2,
  },
  airportTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  airportSubtitle: {
    fontSize: 14,
    color: "#666",
  },
  errorText: {
    color: "red",
    textAlign: "center",
    marginTop: 20,
  },
});

export default AirportListingScreen