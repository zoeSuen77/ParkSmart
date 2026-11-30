import {MapContainer, TileLayer, Marker, Popup} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';


const LOT_COORDINATES =
{
    'Dutch Quad': [42.685791, -73.831376],
    'Colonial Quad':[42.691134, -73.826033],
    'State Quad': [42.685973, -73.817530]
};
export default function CampusMap({lots})
{
    return(
        <MapContainer center ={[42.686, -73.824]} zoom = {15}>
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {lots?.map((lot) =>
            {
                const position = LOT_COORDINATES[lot.name];

                if(position === undefined)
                {
                    return null;
                }
                return(
                    <Marker key={lot.id} position={position}>
                        <Popup>
                            <strong>
                                {lot.name}
                            </strong>
                        </Popup>
                    </Marker>
                );
            })}
        </MapContainer>
    );
}  