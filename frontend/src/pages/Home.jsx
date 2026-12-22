import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="home-page">
      <h1>RouteNinja</h1>
      <p>Smart and Explainable Route Optimization System</p>
      <div className="home-actions">
        <Link to="/login" className="btn btn-primary">Sign In</Link>
        <Link to="/dashboard" className="btn btn-secondary" disabled>Dashboard (Protected)</Link>
      </div>
    </div>
  );
}

export default Home;
