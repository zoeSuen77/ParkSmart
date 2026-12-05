import { useCallback, useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import CampusMap from '../components/CampusMap.jsx';

const STATUS_CLASS = {
  Available: 'status-available',
  Limited: 'status-limited',
  Full: 'status-full',
  Unknown: 'status-unknown',
};

// UI-02 — Campus map + list of all commuter lots with reported status.
export default function LotsPage() {
  const [lots, setLots] = useState(null);
  const [error, setError] = useState(null);
  const requestInProgress = useRef(false);

  const load = useCallback(() => 
  {
    //Checks whether a request is already running before starting another one
    if(requestInProgress.current === true)
    {
      return;
    }
    requestInProgress.current = true;

    setError(null);
    api
      .getLots()
      //Successful request
      .then(({ lots }) => 
      {
        const sortedLots = [...lots];
        sortedLots.sort((lotA, lotB) => 
        {
          //Will get the available space count for each lot. When availability is not known, -1 will sort in to the bottom.
          const countA = lotA.availableCount ?? -1;
          const countB = lotB.availableCount ?? -1;

          return countB - countA; //Sorts from highest to lowest
        });
        setLots(sortedLots); 
      })
      //Failed request
      .catch((err) => 
      {
        setError(err.message);

        //Show an unknown status for parking availability if the request fails
        setLots((previousLots)=>
        {
          if(previousLots === null)
          {
            return null;
          }

          return previousLots.map((lot)=>
          {
            return{
              ...lot,
              availableCount: null,
              status: 'Unknown'
            };
          });
        });
      })
      //Resets the request in progress
      .finally(()=> 
      {
        requestInProgress.current = false; //Allows another requests once the current request ends
      });
  }, []);

  useEffect(() => 
  {
    load();

    //Refreshes the availability of spots every 10 seconds
    const refreshInterval = setInterval(() =>
    {
      load();
    }, 10000);

    //Will not refresh when the user exits the page
    return() =>
    {
      clearInterval(refreshInterval);
    };
  
  }, 
  [load]);

  // Refresh counts whenever the page regains focus (e.g. after a release).
  useEffect(() => {
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  return (
    <section>
      <h1>Commuter Parking Lots</h1>

      <div className ="card map-wrap"> 
        <CampusMap lots={lots}/>
        <p className="hint">
          Select a parking lot below to view its available spaces.
        </p>
      </div>

      {error && (
        <div className="error-box" role="alert">
          <p>Could not load parking lots: {error}</p>
          <button className="btn-secondary" onClick={load}>
            Retry
          </button>
        </div>
      )}

      {!error && lots === null && <p className="loading">Loading parking lots…</p>}

      {!error && lots !== null && lots.length === 0 && (
        <p className="empty-state">No commuter parking lots are in the system yet. Please check back later.</p>
      )}

      {lots?.map((lot) => (
        <Link key={lot.id} to={`/lots/${lot.id}`} className="card lot-card">
          <div className="lot-head">
            <span className="lot-name">{lot.name}</span>
            <span className={`status-pill ${STATUS_CLASS[lot.status]}`}>{lot.status}</span>
          </div>
          <p className="counts">
            {lot.availableCount === null ? (
              <>
                Available: <strong>Unknown</strong> / {lot.capacity} spots
              </>
            ) : (
              <>
                Available: <strong>{lot.availableCount}</strong> / {lot.capacity} spots
              </>
            )}
          </p>
        </Link>
      ))}
    </section>
  );
}
