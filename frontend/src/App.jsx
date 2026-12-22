import { BrowserRouter } from 'react-router-dom';
import { Container } from 'react-bootstrap';
import 'bootstrap/dist/bootstrap.min.css';
import Header from './components/Header.jsx';
import './styles/main.css';

function App() {
  return (
    <BrowserRouter>
      <Container fluid className="app-container">
        <Header />
        <hr />
        <div className="route-view">
          <Outlet />
        </div>
      </Container>
    </BrowserRouter>
  );
}

export default App;
