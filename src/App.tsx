import Nav from "./components/Nav";
import Stage from "./components/stage/Stage";
import Work from "./components/Work";
import "./index.css";

function App() {
  return (
    <>
      <h1 className="sr-only">Peter Kam</h1>
      <Nav />
      <Stage />
      <Work />
    </>
  );
}

export default App;
