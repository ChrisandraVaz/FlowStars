import React from 'react';
import { BrowserRouter as Router, Routes, Route, useParams } from 'react-router-dom';
import SenderFlow from './components/SenderFlow';
import RecipientFlow from './components/RecipientFlow';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SenderFlow />} />
        <Route path="/to/:slug" element={<RecipientWrapper />} />
        <Route path="/gift/:slug" element={<RecipientWrapper />} />
        <Route path="*" element={<SenderFlow />} />
      </Routes>
    </Router>
  );
}

const RecipientWrapper = () => {
  const { slug } = useParams();
  return <RecipientFlow recipientSlug={slug} />;
};

export default App;
