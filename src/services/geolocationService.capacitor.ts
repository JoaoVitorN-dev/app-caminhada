import { Geolocation } from '@capacitor/geolocation';

export interface Position {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export interface TrackingStats {
  distance: number;
  duration: number;
  speed: number;
  positions: Position[];
}

export class GeolocationService {
  private watchId: string | null = null;
  private positions: Position[] = [];
  private startTime: number | null = null;
  private onPositionUpdate?: (position: Position) => void;
  private onStatsUpdate?: (stats: TrackingStats) => void;

  isAvailable(): boolean {
    return true;
  }

  async getCurrentPosition(): Promise<Position> {
    try {
      const permission = await Geolocation.checkPermissions();

      if (permission.location !== 'granted') {
        const request = await Geolocation.requestPermissions();
        if (request.location !== 'granted') {
          throw new Error('Permissão de localização negada');
        }
      }

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      });

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
      };
    } catch (error: any) {
      throw new Error('Erro ao obter localização: ' + error.message);
    }
  }

  async startTracking(
    onPositionUpdate?: (position: Position) => void,
    onStatsUpdate?: (stats: TrackingStats) => void
  ): Promise<void> {
    try {
      const permission = await Geolocation.checkPermissions();

      if (permission.location !== 'granted') {
        const request = await Geolocation.requestPermissions();
        if (request.location !== 'granted') {
          throw new Error('Permissão de localização negada');
        }
      }

      this.onPositionUpdate = onPositionUpdate;
      this.onStatsUpdate = onStatsUpdate;
      this.positions = [];
      this.startTime = Date.now();

      this.watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        },
        (position, err) => {
          if (err) {
            console.error('Erro no rastreamento:', err);
            return;
          }

          if (position) {
            const pos: Position = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp,
            };

            this.positions.push(pos);

            if (this.onPositionUpdate) {
              this.onPositionUpdate(pos);
            }

            if (this.onStatsUpdate) {
              this.onStatsUpdate(this.getStats());
            }
          }
        }
      );
    } catch (error: any) {
      throw new Error('Erro ao iniciar rastreamento: ' + error.message);
    }
  }

  async stopTracking(): Promise<TrackingStats> {
    if (this.watchId !== null) {
      await Geolocation.clearWatch({ id: this.watchId });
      this.watchId = null;
    }

    return this.getStats();
  }

  private calculateDistance(pos1: Position, pos2: Position): number {
    const R = 6371e3;
    const φ1 = (pos1.latitude * Math.PI) / 180;
    const φ2 = (pos2.latitude * Math.PI) / 180;
    const Δφ = ((pos2.latitude - pos1.latitude) * Math.PI) / 180;
    const Δλ = ((pos2.longitude - pos1.longitude) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }


  private getTotalDistance(): number {
    if (this.positions.length < 2) {
      return 0;
    }

    let totalDistance = 0;
    for (let i = 1; i < this.positions.length; i++) {
      totalDistance += this.calculateDistance(
        this.positions[i - 1],
        this.positions[i]
      );
    }

    return totalDistance;
  }


  private getDuration(): number {
    if (!this.startTime) {
      return 0;
    }
    return Math.floor((Date.now() - this.startTime) / 1000);
  }


  private getAverageSpeed(): number {
    const distance = this.getTotalDistance() / 1000;
    const duration = this.getDuration() / 3600;

    if (duration === 0) {
      return 0;
    }

    return distance / duration;
  }


  getStats(): TrackingStats {
    return {
      distance: this.getTotalDistance(),
      duration: this.getDuration(),
      speed: this.getAverageSpeed(),
      positions: [...this.positions],
    };
  }


  getEstimatedSteps(): number {
    const distance = this.getTotalDistance();
    return Math.floor(distance / 0.75);
  }


  getEstimatedCalories(): number {
    const distance = this.getTotalDistance();
    return Math.floor(distance * 0.05);
  }


  async reset(): Promise<void> {
    if (this.watchId !== null) {
      await Geolocation.clearWatch({ id: this.watchId });
      this.watchId = null;
    }
    this.positions = [];
    this.startTime = null;
  }
}


export const geolocationService = new GeolocationService();